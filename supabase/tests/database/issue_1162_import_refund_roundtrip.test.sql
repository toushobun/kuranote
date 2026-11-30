-- #1162：用实际记账 RPC 把源账本的导出字段重建到另一个账本。
-- Excel 编解码由 TypeScript 往返测试覆盖；这里验证数据库关联及核销语义。
begin;
set local search_path = public, extensions;
select no_plan();

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000031', true);
set local role authenticated;

create temporary table replay_ledgers (side text primary key, ledger_id uuid not null);
insert into replay_ledgers
select 'source', (public.create_ledger_with_owner_settings('1162 源账本', 'JPY', '测试成员', 'amber')).id;
insert into replay_ledgers
select 'target', (public.create_ledger_with_owner_settings('1162 导入账本', 'JPY', '测试成员', 'amber')).id;

create temporary table replay_accounts (side text, currency text, id uuid, primary key (side, currency));
insert into replay_accounts
select side, currency, public.create_account_with_holders(
  ledger_id, '1162 ' || currency, 'cash', currency, 0, '{}'::uuid[]
)
from replay_ledgers cross join (values ('JPY'), ('CNY')) c(currency);

reset role;
update public.ledger set transaction_item_special_status_enabled = true
where id in (select ledger_id from replay_ledgers);

insert into public.category (ledger_id, type, name, created_by, updated_by)
select ledger_id, 'expense', '1162 支出', auth.uid(), auth.uid() from replay_ledgers;
insert into public.category (ledger_id, parent_id, type, name, created_by, updated_by)
select c.ledger_id, c.id, 'expense', '1162 明细', auth.uid(), auth.uid()
from public.category c join replay_ledgers l on l.ledger_id = c.ledger_id
where c.name = '1162 支出';
insert into public.merchant (ledger_id, name, created_by, updated_by)
select ledger_id, '1162 商家', auth.uid(), auth.uid() from replay_ledgers;

insert into public.exchange_rate (rate_date, currency, rate_per_eur)
values ('2026-11-25', 'CNY', 10000), ('2026-11-25', 'JPY', 200000)
on conflict (rate_date, currency) do update set rate_per_eur = excluded.rate_per_eur;

set local role authenticated;

create temporary table replay_records (side text, bill integer, id uuid, primary key (side, bill));

create function pg_temp.category_id(p_side text, p_key text) returns uuid
language sql stable as $$
  select c.id from public.category c join replay_ledgers l on l.ledger_id = c.ledger_id
  where l.side = p_side and (
    (p_key = 'expense' and c.name = '1162 明细') or c.system_key::text = p_key
  )
$$;

create function pg_temp.item_id(p_side text, p_bill integer, p_order integer) returns uuid
language sql stable as $$
  select i.id from public.transaction_item i
  join replay_records r on r.id = i.transaction_record_id
  where r.side = p_side and r.bill = p_bill and i.sort_order = p_order
$$;

create function pg_temp.write_bill(
  p_side text, p_bill integer, p_type text, p_date timestamptz,
  p_currency text, p_items jsonb
) returns void language plpgsql as $$
begin
  insert into replay_records
  select p_side, p_bill, public.create_transaction(
    l.ledger_id, p_type, p_date, p_items,
    jsonb_build_array(jsonb_build_object('accountId', a.id)),
    m.id, '1162 往返', '{}'::uuid[]
  )
  from replay_ledgers l
  join replay_accounts a on a.side = l.side and a.currency = p_currency
  join public.merchant m on m.ledger_id = l.ledger_id and m.name = '1162 商家'
  where l.side = p_side;
end;
$$;

-- 同一账单两条支出；第二条是核销目标，第一条仍保持待报销。
select pg_temp.write_bill('source', 1, 'expense', '2026-11-20 10:00:00+09', 'JPY',
  jsonb_build_array(
    jsonb_build_object('categoryId', pg_temp.category_id('source', 'expense'), 'amount', 200, 'specialStatus', 'pending_reimbursement'),
    jsonb_build_object('categoryId', pg_temp.category_id('source', 'expense'), 'amount', 1000, 'specialStatus', 'pending_reimbursement')
  )
);
select pg_temp.write_bill('source', 2, 'income', '2026-11-21 10:00:00+09', 'JPY',
  jsonb_build_array(jsonb_build_object(
    'categoryId', pg_temp.category_id('source', 'refund'), 'amount', 300,
    'refundedItemId', pg_temp.item_id('source', 1, 1)
  ))
);
select pg_temp.write_bill('source', 3, 'income', '2026-11-25 10:00:00+09', 'CNY',
  jsonb_build_array(jsonb_build_object(
    'categoryId', pg_temp.category_id('source', 'reimbursement'), 'amount', 50,
    'reimbursementItemId', pg_temp.item_id('source', 1, 1)
  ))
);

-- 模拟 Excel 的收支行：保留原金额、系统分类、待报销标记和原支出行，
-- 不复制原 UUID 或数据库计算后的净额/结清状态。
create temporary table replay_sheet as
with rows as (
  select r.bill, i.id, i.sort_order, i.amount,
    coalesce(c.system_key::text, 'expense') as category_key,
    i.special_status is not null as pending,
    tr.transaction_at, a.currency,
    row_number() over (order by r.bill, i.sort_order) + 1 as excel_row
  from replay_records r
  join public.transaction_record tr on tr.id = r.id
  join public.transaction_item i on i.transaction_record_id = r.id
  join public.category c on c.id = i.category_id
  join public.transaction_payment p on p.transaction_record_id = r.id
  join public.account a on a.id = p.account_id
  where r.side = 'source'
)
select s.*, e.excel_row as original_expense_row
from rows s
left join public.transaction_item_refund_link f on f.refund_income_item_id = s.id
left join public.transaction_item_reimbursement_link b on b.reimbursement_income_item_id = s.id
left join rows e on e.id = coalesce(f.refunded_item_id, b.target_expense_item_id);

select is((select count(*) from replay_sheet), 4::bigint, '导出保留所有四条明细');
select results_eq(
  $$select excel_row, original_expense_row from replay_sheet where original_expense_row is not null order by excel_row$$,
  $$values (4::bigint, 3::bigint), (5::bigint, 3::bigint)$$,
  '部分退款与跨币种报销均指向第二条支出'
);

-- 按账单恢复原支出，然后用新账本明细 ID 恢复收入关联。
do $$
declare
  b record;
  payload jsonb;
begin
  for b in select bill, transaction_at, currency from replay_sheet
    group by bill, transaction_at, currency order by bill
  loop
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'categoryId', pg_temp.category_id('target', s.category_key),
      'amount', s.amount,
      'specialStatus', case when s.pending then 'pending_reimbursement' end,
      'refundedItemId', case when s.category_key = 'refund'
        then pg_temp.item_id('target', e.bill, e.sort_order) end,
      'reimbursementItemId', case when s.category_key = 'reimbursement'
        then pg_temp.item_id('target', e.bill, e.sort_order) end
    )) order by s.sort_order) into payload
    from replay_sheet s left join replay_sheet e on e.excel_row = s.original_expense_row
    where s.bill = b.bill;
    perform pg_temp.write_bill('target', b.bill,
      case when b.bill = 1 then 'expense' else 'income' end,
      b.transaction_at, b.currency, payload);
  end loop;
end;
$$;

select is((select count(*) from replay_records where side = 'target'), 3::bigint, '三个账单全部写入');
select is(
  (select refunded_item_id from public.transaction_item_refund_link
    where refund_income_item_id = pg_temp.item_id('target', 2, 0)),
  pg_temp.item_id('target', 1, 1), '退款关联新账本正确的第二条支出'
);
select is(
  (select target_expense_item_id from public.transaction_item_reimbursement_link
    where reimbursement_income_item_id = pg_temp.item_id('target', 3, 0)),
  pg_temp.item_id('target', 1, 1), '报销关联新账本正确的第二条支出'
);
select is(
  (select special_status::text from public.transaction_item where id = pg_temp.item_id('target', 1, 0)),
  'pending_reimbursement', '未核销的明细仍为待报销'
);
select is(
  (select business_net_amount from public.transaction_item_with_refund where id = pg_temp.item_id('target', 1, 1)),
  0::numeric, '原支出全部核销'
);
select is(
  (select business_net_amount from public.transaction_item_with_refund where id = pg_temp.item_id('target', 3, 0)),
  15::numeric, '跨币种报销倒赚 15 CNY'
);

create function pg_temp.snapshot(p_side text) returns table (
  bill integer, sort_order integer, amount numeric, special_status text,
  refunded_amount numeric, reimbursement_amount numeric, business_net_amount numeric,
  is_refund_income boolean, is_reimbursement_income boolean
) language sql stable as $$
  select r.bill, i.sort_order, i.amount, i.special_status::text,
    i.refunded_amount, i.reimbursement_amount, i.business_net_amount,
    i.is_refund_income, i.is_reimbursement_income
  from replay_records r join public.transaction_item_with_refund i on i.transaction_record_id = r.id
  where r.side = p_side order by r.bill, i.sort_order
$$;

select results_eq(
  $$select * from pg_temp.snapshot('target')$$,
  $$select * from pg_temp.snapshot('source')$$,
  '新旧账本的原金额、待报销、核销、倒赚及收入角色逐条一致'
);

select * from finish();
rollback;
