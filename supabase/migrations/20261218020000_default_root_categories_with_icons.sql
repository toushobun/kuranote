-- #1223 创建账本确认页的默认大分类也显示 KuraNote 图标：返回值加上 icon_name。
-- 返回列变化不能 create or replace，先删除再按原权限重建。
drop function public.get_ledger_default_root_categories();

create function public.get_ledger_default_root_categories()
returns table (name text, icon_name text, sort_order integer)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select d.name, d.icon_name, d.sort_order
    from public.ledger_default_categories() d
    where d.parent_name is null
    order by d.sort_order;
$$;

revoke all on function public.get_ledger_default_root_categories() from public, anon, authenticated, service_role;
grant execute on function public.get_ledger_default_root_categories() to authenticated;
