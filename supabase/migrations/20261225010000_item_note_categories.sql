-- #1420：拍照记账识别出的商品名（明细备注）带出以前同一商品名记过的分类。
-- 每个商品名取最近一笔有效记录里那条明细的分类（未归档的小分类）；非账本成员返回空。
begin;

create or replace function public.load_item_note_categories(p_ledger_id uuid, p_notes text[])
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select coalesce(jsonb_agg(jsonb_build_object(
        'note', picked.note, 'categoryId', picked.category_id
    ) order by picked.note), '[]'::jsonb)
    from (
        select distinct on (i.note) i.note, i.category_id
        from public.transaction_item i
        join public.transaction_record r on r.id = i.transaction_record_id and r.ledger_id = i.ledger_id
        join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
        where i.ledger_id = p_ledger_id
          and i.note = any(p_notes)
          and r.status = 'active'
          and c.parent_id is not null and not c.is_archived
          and public.current_user_is_active_ledger_member(p_ledger_id)
        order by i.note, r.transaction_at desc, r.created_at desc, i.id desc
    ) picked;
$$;

revoke all on function public.load_item_note_categories(uuid, text[]) from public, anon;
grant execute on function public.load_item_note_categories(uuid, text[]) to authenticated;

commit;
