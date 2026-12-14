-- #1196：整笔折算后没有超出原支出剩余时，收入侧不再往返取整。
create or replace function public.transaction_link_allocations(
    p_ledger_id uuid, p_target_id uuid
)
returns table (
    target_id uuid,
    income_id uuid,
    is_refund boolean,
    income_amount numeric,
    income_currency text,
    target_currency text,
    converted_amount numeric,
    applied_target numeric,
    applied_income numeric,
    rate numeric,
    rate_date date
)
-- 对象引用全部写明 public；无函数级 SET 才能让 PostgreSQL 内联并优化关联查询。
language sql stable security invoker
as $$
with target as (
    select
        ti.id, ti.amount,
        tr.status = 'active' as is_active,
        coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a
              on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = ti.ledger_id
              and p.transaction_record_id = ti.transaction_record_id
            order by p.sort_order, p.id
            limit 1
        ), ledger.base_currency) as currency,
        ledger.base_currency
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id and tr.ledger_id = ti.ledger_id
    join public.ledger ledger on ledger.id = ti.ledger_id
    where ti.ledger_id = p_ledger_id and ti.id = p_target_id
),
links as (
    select
        l.refund_income_item_id as income_id,
        l.refund_amount as amount,
        true as is_refund
    from public.transaction_item_refund_link l
    where l.ledger_id = p_ledger_id and l.refunded_item_id = p_target_id
    union all
    select
        l.reimbursement_income_item_id,
        l.reimbursement_amount,
        false
    from public.transaction_item_reimbursement_link l
    where l.ledger_id = p_ledger_id and l.target_expense_item_id = p_target_id
),
events as (
    select
        target.id as target_id,
        target.amount as target_amount,
        target.is_active as target_active,
        target.currency as target_currency,
        link.income_id,
        link.amount as income_amount,
        link.is_refund,
        coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a
              on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = income.ledger_id
              and p.transaction_record_id = income.transaction_record_id
            order by p.sort_order, p.id
            limit 1
        ), target.base_currency) as income_currency,
        record.transaction_at,
        record.created_at as record_created_at,
        income.sort_order
    from target
    join links link on true
    join public.transaction_item income
      on income.id = link.income_id and income.ledger_id = p_ledger_id
    join public.transaction_record record
      on record.id = income.transaction_record_id
     and record.ledger_id = income.ledger_id
     and record.status = 'active'
),
rated as (
    select e.*, fx.rate, fx.rate_date,
        case when fx.rate > 0 then round(
            e.income_amount * fx.rate,
            public.transaction_currency_decimal_places(e.target_currency)
        ) else 0::numeric end as converted_amount
    from events e
    cross join lateral public.exchange_rate_with_date(
        e.income_currency,
        e.target_currency,
        public.transaction_record_local_date(e.transaction_at)
    ) fx
),
ordered as (
    select rated.*,
        coalesce(sum(rated.converted_amount) over (
            partition by rated.target_id
            order by rated.transaction_at, rated.record_created_at,
                     rated.sort_order, rated.income_id
            rows between unbounded preceding and 1 preceding
        ), 0::numeric) as prior_amount
    from rated
),
allocated as (
    select ordered.*,
        case when ordered.target_active and ordered.rate > 0 then
            least(
                ordered.converted_amount,
                greatest(ordered.target_amount - ordered.prior_amount, 0::numeric)
            )
        else 0::numeric end as actual_target
    from ordered
)
select
    a.target_id, a.income_id, a.is_refund, a.income_amount,
    a.income_currency, a.target_currency, a.converted_amount,
    a.actual_target as applied_target,
    case
        when a.rate > 0 and a.target_active
             and a.actual_target = a.converted_amount then a.income_amount
        when a.rate > 0 then round(
            a.actual_target / a.rate,
            public.transaction_currency_decimal_places(a.income_currency)
        )
        else 0::numeric
    end as applied_income,
    a.rate, a.rate_date
from allocated a;
$$;
