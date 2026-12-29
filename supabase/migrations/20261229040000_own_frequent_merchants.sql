-- 常用商家各自分开：只列自己亲手记过的商家，不再用其他成员的记录补满（导入的仍不算）。
-- 自己记过的不足上限时就少显示，没有记过时不显示常用商家。
begin;

create or replace function public.load_frequent_transaction_merchants(p_ledger_id uuid, p_limit integer)
returns table (merchant_id uuid, record_count bigint)
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select r.merchant_id, count(*) as record_count
    from public.transaction_record r
    join public.merchant m on m.id = r.merchant_id and m.ledger_id = r.ledger_id
    where r.ledger_id = p_ledger_id and r.status = 'active'
      and not m.is_archived and public.current_user_is_active_ledger_member(p_ledger_id)
      and public.entry_habit_tier(r.id, r.created_by) = 1
    group by r.merchant_id
    order by record_count desc, r.merchant_id
    limit greatest(p_limit, 0);
$$;

commit;
