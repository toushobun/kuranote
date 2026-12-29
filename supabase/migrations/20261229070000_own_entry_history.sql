-- 记账习惯完全按自己：选商家后带出的账户/明细/常用金额、退款报销带出的商家与收款账户，
-- 只看自己亲手记的记录。其他成员的记录和导入的记录都不算；自己没记过就什么都不带出。
begin;

create or replace function public.load_merchant_entry_history(p_ledger_id uuid, p_merchant_id uuid, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    with picked as (
        select r.id, r.transaction_at, r.created_at
        from public.transaction_record r
        where r.ledger_id = p_ledger_id and r.merchant_id = p_merchant_id
          and r.status = 'active'
          and public.current_user_is_active_ledger_member(p_ledger_id)
          and public.entry_habit_tier(r.id, r.created_by) = 1
        order by r.transaction_at desc, r.created_at desc, r.id desc
        limit greatest(p_limit, 0)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'payments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'accountId', p.account_id, 'currency', a.currency, 'isArchived', a.is_archived
            ) order by p.sort_order, p.id), '[]'::jsonb)
            from public.transaction_payment p
            join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
        ),
        'items', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'categoryId', i.category_id, 'amount', i.amount::text
            ) order by i.sort_order, i.id), '[]'::jsonb)
            from public.transaction_item i
            join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
              and c.parent_id is not null and not c.is_archived
        )
    ) order by r.transaction_at desc, r.created_at desc, r.id desc), '[]'::jsonb)
    from picked r;
$$;

create or replace function public.load_transaction_offset_entry(p_ledger_id uuid, p_record_id uuid, p_kind text)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  source public.transaction_record%rowtype;
  preferred_merchant uuid;
  source_account uuid;
  source_currency text;
  source_account_archived boolean;
  candidates jsonb;
begin
  if p_kind not in ('refund', 'reimbursement') or p_kind is null or not exists (
    select 1 from public.ledger_member lm join public.app_user u on u.id = lm.user_id
    join public.ledger ledger on ledger.id = lm.ledger_id and not ledger.is_archived and ledger.setup_status = 'completed' and ledger.transaction_item_special_status_enabled
    where lm.ledger_id = p_ledger_id and lm.user_id = auth.uid()
      and lm.status = 'active' and u.status = 'active' and lm.role in ('owner', 'admin', 'member')
  ) then return null; end if;
  select * into source from public.transaction_record
    where ledger_id = p_ledger_id and id = p_record_id and status = 'active' and type = 'normal';
  if not found then return null; end if;
  -- 与编辑页一致，普通记录按原始收支净额判断展示类型。
  if coalesce((select sum(case when c.type = 'expense' then i.amount else -i.amount end)
    from public.transaction_item i join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
    where i.ledger_id = p_ledger_id and i.transaction_record_id = p_record_id), 0) <= 0
    then return null; end if;
  if p_kind = 'reimbursement' and not exists (
    select 1 from public.transaction_item i where i.ledger_id = p_ledger_id
      and i.transaction_record_id = p_record_id and i.special_status = 'pending_reimbursement'
  ) then return null; end if;

  select p.account_id, a.currency, a.is_archived into source_account, source_currency, source_account_archived
    from public.transaction_payment p join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
    where p.ledger_id = p_ledger_id and p.transaction_record_id = p_record_id order by p.sort_order, p.id limit 1;
  if source_account is null then return null; end if;

  -- 先用原商家索引定位关联历史，首次报销才聚合账本的报销关联。
  -- 关联历史只看自己亲手记的；其他成员的和导入的都不算。
  select h.merchant_id into preferred_merchant
    from public.transaction_offset_merchant_history(p_ledger_id, p_kind, source.merchant_id) h
    where h.habit_tier = 1
    group by h.merchant_id
    order by count(*) desc, max(h.transaction_at) desc, h.merchant_id limit 1;
  if preferred_merchant is null and p_kind = 'reimbursement' then
    select h.merchant_id into preferred_merchant
      from public.transaction_offset_merchant_history(p_ledger_id, p_kind) h
      where h.habit_tier = 1
      group by h.merchant_id
      order by count(*) desc, max(h.transaction_at) desc, h.merchant_id limit 1;
  end if;
  if preferred_merchant is null and p_kind = 'refund' then
    -- 原商家已归档时不能作为新记账商家；交由用户手动选择。
    select m.id into preferred_merchant from public.merchant m
      where m.id = source.merchant_id and m.ledger_id = p_ledger_id and not m.is_archived;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'transactionRecordId', source.id, 'transactionAt', source.transaction_at,
    'merchantId', source.merchant_id, 'merchantName', m.name, 'merchantIconUrl', m.icon_url,
    'accountId', source_account, 'accountCurrency', source_currency, 'accountName', a.name,
    'categoryName', c.name, 'parentCategoryName', pc.name,
    'amount', trim_scale(i.amount)::text, 'refundedAmount', trim_scale(i.refunded_amount)::text,
    'reimbursementAmount', trim_scale(i.reimbursement_amount)::text,
    'remainingRefundableAmount', trim_scale(i.remaining_offset_amount)::text,
    'manuallySettled', i.manually_settled, 'isSettled', i.is_settled,
    'note', coalesce(nullif(trim(i.note), ''), source.note)
  ) order by i.sort_order, i.id), '[]'::jsonb) into candidates
  from public.transaction_item_with_refund_and_manual_settlement i
  join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id and c.type = 'expense'
  left join public.category pc on pc.id = c.parent_id and pc.ledger_id = i.ledger_id
  left join public.merchant m on m.id = source.merchant_id and m.ledger_id = p_ledger_id
  join public.account a on a.id = source_account and a.ledger_id = p_ledger_id
  where i.ledger_id = p_ledger_id and i.transaction_record_id = p_record_id
    and (p_kind = 'refund' or i.special_status in ('pending_reimbursement', 'reimbursed', 'reimbursement_surplus'));
  return jsonb_build_object(
    'entry', jsonb_build_object('kind', p_kind, 'merchantId', preferred_merchant,
      'accountId', case when source_account_archived then '' else source_account::text end, 'candidates', candidates),
    'merchantHistory', public.load_merchant_entry_history(p_ledger_id, preferred_merchant, 20)
  );
end;
$$;

commit;
