-- #1352：首页问候语偏好（是否启用、显示哪些国家的节日）与问候语用的本人记账时间。
begin;

alter table public.app_user
add column home_greeting_enabled boolean not null default true,
add column home_greeting_holiday_countries text[] not null default array['CN']::text[];

alter table public.app_user
add constraint app_user_home_greeting_holiday_countries_check
check (
    home_greeting_holiday_countries <@ array['CN', 'JP', 'US']::text[]
    and cardinality(home_greeting_holiday_countries) <= 3
);

create index transaction_record_created_by_created_at_idx
    on public.transaction_record (created_by, created_at)
    where status = 'active';

-- 调用者自己亲手记的有效记录（导入的不算）中，最早与最近的录入时间。
create function public.get_own_entry_time_span()
returns table (
    first_created_at timestamptz,
    last_created_at timestamptz
)
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $$
    select min(tr.created_at), max(tr.created_at)
    from public.transaction_record tr
    where tr.created_by = (select auth.uid())
      and tr.status = 'active'
      and not exists (
          select 1
          from public.transaction_record_import_source s
          where s.transaction_record_id = tr.id
      );
$$;

revoke all on function public.get_own_entry_time_span()
    from public, anon, service_role;
grant execute on function public.get_own_entry_time_span()
    to authenticated;

comment on function public.get_own_entry_time_span() is
    '首页问候语用：本人亲手记的有效记录（不含导入）的最早与最近录入时间。';

commit;
