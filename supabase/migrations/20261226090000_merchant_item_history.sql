-- #1420：拍照记账带出分类。读这个商家最近有效记录里的明细（备注、分类），
-- 用来按相近商品名找分类、以及取这个商家最常用的分类；非账本成员返回空。
begin;

create or replace function public.load_merchant_item_history(p_ledger_id uuid, p_merchant_id uuid, p_limit integer)
returns table(note text, category_id uuid)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select i.note, i.category_id
    from public.transaction_item i
    join public.transaction_record r on r.id = i.transaction_record_id and r.ledger_id = i.ledger_id
    join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
    where i.ledger_id = p_ledger_id
      and r.merchant_id = p_merchant_id
      and r.status = 'active'
      and c.parent_id is not null and not c.is_archived
      and public.current_user_is_active_ledger_member(p_ledger_id)
    order by r.transaction_at desc, r.created_at desc, i.sort_order, i.id
    limit greatest(p_limit, 0);
$$;

revoke all on function public.load_merchant_item_history(uuid, uuid, integer) from public, anon;
grant execute on function public.load_merchant_item_history(uuid, uuid, integer) to authenticated;

commit;
