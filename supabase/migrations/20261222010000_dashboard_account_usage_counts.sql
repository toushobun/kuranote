-- #1271：首页「账户余额」按当月 / 上月使用次数挑选账户。
-- 每个账户在给定的两个月份区间内被多少笔有效记录使用（同一笔记录多次使用同一账户只计 1 次）。
-- 记录与账户的对应关系沿用 transaction_account_movement（普通记录的付款账户、转账 / 余额调整的明细账户），
-- RLS 按调用者权限过滤。
begin;

create function public.list_dashboard_account_usage_counts(
    p_ledger_id uuid,
    p_previous_month_start timestamptz,
    p_current_month_start timestamptz,
    p_next_month_start timestamptz
)
returns table (
    account_id uuid,
    current_month_count integer,
    previous_month_count integer
)
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $$
    select
        m.account_id,
        count(distinct tr.id) filter (
            where tr.transaction_at >= p_current_month_start
        )::integer,
        count(distinct tr.id) filter (
            where tr.transaction_at < p_current_month_start
        )::integer
    from public.transaction_record tr
    join public.transaction_account_movement m
        on m.transaction_record_id = tr.id
       and m.ledger_id = tr.ledger_id
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.transaction_at >= p_previous_month_start
      and tr.transaction_at < p_next_month_start
    group by m.account_id;
$$;

revoke all on function public.list_dashboard_account_usage_counts(uuid, timestamptz, timestamptz, timestamptz)
    from public, anon, service_role;
grant execute on function public.list_dashboard_account_usage_counts(uuid, timestamptz, timestamptz, timestamptz)
    to authenticated;

comment on function public.list_dashboard_account_usage_counts(uuid, timestamptz, timestamptz, timestamptz) is
    '首页账户余额排序用：各账户当月与上月被有效记录使用的笔数。';

commit;
