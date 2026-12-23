-- 记账习惯按记账人判断：常用商家、选商家后带出的账户/明细/金额、退款报销带出的商家，
-- 只看「自己亲手记的」，没有再看其他成员亲手记的；导入的记录（Excel / 随手记）不算任何人的习惯。
begin;

-- 导入记录的来源。导入任务 30 天后会被清理，这里永久保留「这条记录是导入的」。
-- 只由导入执行单元写回记录 ID 时的触发器写入，用户不能直接改。
create table public.transaction_record_import_source (
    transaction_record_id uuid primary key
        references public.transaction_record(id) on delete cascade,
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    source text not null check (source in ('excel', 'suishouji')),
    created_at timestamptz not null default now()
);

alter table public.transaction_record_import_source enable row level security;
revoke all on public.transaction_record_import_source from public, anon, authenticated, service_role;
grant select on public.transaction_record_import_source to authenticated;

create policy transaction_record_import_source_member_read
    on public.transaction_record_import_source
    for select
    to authenticated
    using (public.current_user_is_active_ledger_member(ledger_id));

create function public.record_import_job_unit_source()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    if new.transaction_record_id is null
       or new.transaction_record_id is not distinct from old.transaction_record_id then
        return null;
    end if;
    -- 记录必须属于导入任务所在的账本。
    insert into public.transaction_record_import_source (transaction_record_id, ledger_id, source)
    select r.id, r.ledger_id, job.source
    from public.import_job job
    join public.transaction_record r on r.id = new.transaction_record_id and r.ledger_id = job.ledger_id
    where job.id = new.job_id
    on conflict (transaction_record_id) do nothing;
    return null;
end;
$$;

revoke all on function public.record_import_job_unit_source() from public, anon, authenticated;

create trigger import_job_unit_record_import_source
    after update of transaction_record_id on public.import_job_unit
    for each row
    execute function public.record_import_job_unit_source();

-- 已有的导入记录：从还没被清理的导入任务补上。
insert into public.transaction_record_import_source (transaction_record_id, ledger_id, source)
select r.id, r.ledger_id, job.source
from public.import_job_unit unit
join public.import_job job on job.id = unit.job_id
join public.transaction_record r on r.id = unit.transaction_record_id and r.ledger_id = job.ledger_id
on conflict (transaction_record_id) do nothing;

-- 记录对当前用户的习惯层级：1 = 自己亲手记的，2 = 其他成员亲手记的，null = 导入的（不算习惯）。
create function public.entry_habit_tier(p_record_id uuid, p_created_by uuid)
returns integer
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when exists (
            select 1 from public.transaction_record_import_source s
            where s.transaction_record_id = p_record_id
        ) then null
        when p_created_by is not distinct from (select auth.uid()) then 1
        else 2
    end;
$$;

revoke all on function public.entry_habit_tier(uuid, uuid) from public, anon;
grant execute on function public.entry_habit_tier(uuid, uuid) to authenticated;

-- 常用商家：先按自己亲手记的次数排，不满再用其他成员亲手记的补齐。
create or replace function public.load_frequent_transaction_merchants(p_ledger_id uuid, p_limit integer)
returns table (merchant_id uuid, record_count bigint)
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    with counted as (
        select r.merchant_id,
            count(*) filter (where t.tier = 1) as own_count,
            count(*) filter (where t.tier = 2) as other_count
        from public.transaction_record r
        join public.merchant m on m.id = r.merchant_id and m.ledger_id = r.ledger_id
        cross join lateral (select public.entry_habit_tier(r.id, r.created_by) as tier) t
        where r.ledger_id = p_ledger_id and r.status = 'active'
          and not m.is_archived and public.current_user_is_active_ledger_member(p_ledger_id)
          and t.tier is not null
        group by r.merchant_id
    )
    select c.merchant_id,
        case when c.own_count > 0 then c.own_count else c.other_count end as record_count
    from counted c
    order by (c.own_count > 0) desc,
        case when c.own_count > 0 then c.own_count else c.other_count end desc,
        c.merchant_id
    limit greatest(p_limit, 0);
$$;

-- 商家最近的记账：自己亲手记过就只看自己的，否则看其他成员亲手记的。
create or replace function public.load_merchant_entry_history(p_ledger_id uuid, p_merchant_id uuid, p_limit integer)
returns jsonb
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    with candidates as (
        select r.id, r.transaction_at, r.created_at, t.tier
        from public.transaction_record r
        cross join lateral (select public.entry_habit_tier(r.id, r.created_by) as tier) t
        where r.ledger_id = p_ledger_id and r.merchant_id = p_merchant_id
          and r.status = 'active'
          and public.current_user_is_active_ledger_member(p_ledger_id)
          and t.tier is not null
    ), picked as (
        select c.id, c.transaction_at, c.created_at
        from candidates c
        where c.tier = (select min(tier) from candidates)
        order by c.transaction_at desc, c.created_at desc, c.id desc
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

-- 退款/报销关联历史：带上收入记录的习惯层级，供带出商家时先看自己亲手记的。
drop function public.transaction_offset_merchant_history(uuid, text, uuid);

create function public.transaction_offset_merchant_history(p_ledger_id uuid, p_kind text, p_source_merchant_id uuid default null)
returns table (source_merchant_id uuid, merchant_id uuid, transaction_at timestamptz, habit_tier integer)
language sql
stable
as $$
  with links as not materialized (
    select l.refunded_item_id target_id, l.refund_income_item_id income_id
      from public.transaction_item_refund_link l where p_kind = 'refund' and l.ledger_id = p_ledger_id
    union all
    select l.target_expense_item_id, l.reimbursement_income_item_id
      from public.transaction_item_reimbursement_link l where p_kind = 'reimbursement' and l.ledger_id = p_ledger_id
  ), targets as (
    -- 来源商家先走商家、明细索引；账本回退只枚举有关联的目标，不扫全账本记录。
    select e.id
      from public.transaction_record er
      join public.transaction_item e on e.transaction_record_id = er.id and e.ledger_id = p_ledger_id
      where p_source_merchant_id is not null and er.merchant_id = p_source_merchant_id
        and er.ledger_id = p_ledger_id and er.status = 'active'
    union
    select l.target_id from links l where p_source_merchant_id is null
  )
  select er.merchant_id, ir.merchant_id, ir.transaction_at, public.entry_habit_tier(ir.id, ir.created_by)
    from targets t
    join public.transaction_item e on e.id = t.id and e.ledger_id = p_ledger_id
    join public.transaction_record er on er.id = e.transaction_record_id and er.ledger_id = p_ledger_id and er.status = 'active'
    -- 保留相关子查询边界，使每个目标通过已有核销目标索引查找，避免整张关联表散列扫描。
    cross join lateral (select l.income_id from links l where l.target_id = t.id offset 0) l
    join public.transaction_item i on i.id = l.income_id and i.ledger_id = p_ledger_id
    join public.transaction_record ir on ir.id = i.transaction_record_id and ir.ledger_id = p_ledger_id and ir.status = 'active'
    join public.merchant m on m.id = ir.merchant_id and m.ledger_id = p_ledger_id and not m.is_archived;
$$;

revoke all on function public.transaction_offset_merchant_history(uuid, text, uuid) from public, anon, authenticated;

-- 退款/报销带出商家：先看自己亲手记的关联，没有再看其他成员的；导入的不算。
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
  -- 关联历史按记账人习惯：先看自己亲手记的，没有再看其他成员亲手记的；导入的不算。
  select h.merchant_id into preferred_merchant
    from (select h0.*, min(h0.habit_tier) over () as best_tier
      from public.transaction_offset_merchant_history(p_ledger_id, p_kind, source.merchant_id) h0) h
    where h.habit_tier = h.best_tier
    group by h.merchant_id
    order by count(*) desc, max(h.transaction_at) desc, h.merchant_id limit 1;
  if preferred_merchant is null and p_kind = 'reimbursement' then
    select h.merchant_id into preferred_merchant
      from (select h0.*, min(h0.habit_tier) over () as best_tier
        from public.transaction_offset_merchant_history(p_ledger_id, p_kind) h0) h
      where h.habit_tier = h.best_tier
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
