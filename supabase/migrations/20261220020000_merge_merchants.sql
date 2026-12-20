-- #1237：合并两个已有商家。
-- 被合并商家的有效记录改到目标商家；名称和别名转为目标商家的别名；被合并商家归档。
-- 已删除的记录保留原商家（与归档商家的处理一致），不需要改写。

create function public.merge_merchants(
    p_ledger_id uuid,
    p_source_merchant_id uuid,
    p_target_merchant_id uuid,
    p_name text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_user_id uuid := auth.uid();
    v_source public.merchant%rowtype;
    v_target public.merchant%rowtype;
    v_name text := btrim(coalesce(p_name, ''));
    v_note text;
    v_locked integer;
    v_source_aliases text[];
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;
    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;
    if p_source_merchant_id is null
       or p_target_merchant_id is null
       or p_source_merchant_id = p_target_merchant_id then
        raise exception 'merchant_merge_invalid'
            using errcode = '22023', detail = 'merchant_merge_invalid';
    end if;

    -- 按 id 顺序锁住两边商家，避免两个方向同时合并时互相等待。
    select count(*) into v_locked
    from (
        select m.id from public.merchant m
        where m.ledger_id = p_ledger_id
          and m.is_archived = false
          and m.id in (p_source_merchant_id, p_target_merchant_id)
        order by m.id
        for update
    ) locked;
    if v_locked <> 2 then return false; end if;

    select * into v_source from public.merchant where id = p_source_merchant_id;
    select * into v_target from public.merchant where id = p_target_merchant_id;

    if v_name not in (v_source.name, v_target.name) then
        raise exception 'merchant_merge_name_invalid'
            using errcode = '22023', detail = 'merchant_merge_name_invalid';
    end if;

    v_note := case
        when nullif(btrim(coalesce(v_source.note, '')), '') is null then v_target.note
        when nullif(btrim(coalesce(v_target.note, '')), '') is null then v_source.note
        else v_target.note || E'\n' || v_source.note
    end;
    if length(coalesce(v_note, '')) > 1000 then
        raise exception 'merchant_merge_note_too_long'
            using errcode = '22023', detail = 'merchant_merge_note_too_long';
    end if;

    select coalesce(array_agg(ma.alias order by ma.sort_order, ma.created_at, ma.id), '{}')
    into v_source_aliases
    from public.merchant_alias ma
    where ma.merchant_id = p_source_merchant_id
      and not ma.is_archived;

    update public.transaction_record tr
    set merchant_id = p_target_merchant_id
    where tr.ledger_id = p_ledger_id
      and tr.merchant_id = p_source_merchant_id
      and tr.status = 'active';

    -- 先归档被合并商家及其别名，释放「有效商家名称唯一」约束。
    update public.merchant_alias ma
    set is_archived = true,
        archived_at = now(),
        archived_by = v_user_id,
        is_preferred = false,
        updated_by = v_user_id
    where ma.merchant_id = p_source_merchant_id
      and not ma.is_archived;

    update public.merchant m
    set is_archived = true,
        archived_at = now(),
        archived_by = v_user_id,
        updated_by = v_user_id
    where m.id = p_source_merchant_id;

    update public.merchant m
    set name = v_name,
        note = v_note,
        updated_by = v_user_id
    where m.id = p_target_merchant_id;

    -- 与合并后名称相同的别名已无意义，归档。
    update public.merchant_alias ma
    set is_archived = true,
        archived_at = now(),
        archived_by = v_user_id,
        is_preferred = false,
        updated_by = v_user_id
    where ma.merchant_id = p_target_merchant_id
      and not ma.is_archived
      and lower(ma.alias) = lower(v_name);

    -- 没被选中的名称与被合并商家的别名都存为目标商家的别名（重复的跳过）。
    insert into public.merchant_alias (merchant_id, alias, sort_order, created_by, updated_by)
    select p_target_merchant_id, candidate.alias, 0, v_user_id, v_user_id
    from (
        select distinct on (lower(names.alias)) names.alias, names.ord
        from (
            select v_target.name as alias, 0 as ord
            union all
            select v_source.name, 1
            union all
            select aliases.alias, 1 + aliases.ord::integer
            from unnest(v_source_aliases) with ordinality aliases(alias, ord)
        ) names
        where lower(names.alias) <> lower(v_name)
        order by lower(names.alias), names.ord
    ) candidate
    where not exists (
        select 1 from public.merchant_alias existing
        where existing.merchant_id = p_target_merchant_id
          and not existing.is_archived
          and lower(existing.alias) = lower(candidate.alias)
    )
    order by candidate.ord;

    return true;
end;
$$;

revoke all on function public.merge_merchants(uuid, uuid, uuid, text)
    from public, anon, service_role;
grant execute on function public.merge_merchants(uuid, uuid, uuid, text)
    to authenticated;

comment on function public.merge_merchants(uuid, uuid, uuid, text) is
    '同事务合并两个商家：有效记录改到目标商家，没选中的名称与别名存为目标商家别名，被合并商家归档。';

-- 合并商家时选择目标用：各有效商家的有效记录笔数（RLS 按调用者权限过滤）。
create function public.list_merchant_record_counts(p_ledger_id uuid)
returns table (merchant_id uuid, record_count integer)
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $$
    select tr.merchant_id, count(*)::integer
    from public.transaction_record tr
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.merchant_id is not null
    group by tr.merchant_id;
$$;

revoke all on function public.list_merchant_record_counts(uuid)
    from public, anon, service_role;
grant execute on function public.list_merchant_record_counts(uuid)
    to authenticated;

comment on function public.list_merchant_record_counts(uuid) is
    '商家合并选择目标时显示的各商家有效记录笔数。';
