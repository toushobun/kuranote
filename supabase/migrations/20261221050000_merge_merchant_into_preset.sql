-- #1250：把已有商家合并到还没添加到账本的预设商家。
-- 同一事务内先按预设添加商家（图标、官网、别名、商家分类），再走 merge_merchants 合并。
-- 预设商家因已存在（名称或别名对上）被跳过时返回 false，由调用方提示刷新后重试。

create function public.merge_merchant_into_preset(
    p_ledger_id uuid,
    p_source_merchant_id uuid,
    p_payload jsonb,
    p_name text
)
returns boolean
language plpgsql
security invoker
set search_path = pg_catalog, pg_temp
as $$
declare
    v_preset_name text;
    v_target_id uuid;
begin
    if p_payload is null
       or jsonb_typeof(p_payload -> 'merchants') is distinct from 'array'
       or jsonb_array_length(p_payload -> 'merchants') <> 1 then
        raise exception 'merchant_preset_invalid'
            using errcode = '22023', detail = 'merchant_preset_invalid';
    end if;
    v_preset_name := btrim(p_payload -> 'merchants' -> 0 ->> 'name');

    -- 权限、账本锁与预设资料校验都由 add_merchant_presets 负责。
    if public.add_merchant_presets(p_ledger_id, p_payload) <> 1 then
        return false;
    end if;

    -- 已有同名商家时上面会跳过，所以这里找到的就是刚添加的预设商家。
    select m.id into v_target_id
    from public.merchant m
    where m.ledger_id = p_ledger_id
      and m.is_archived = false
      and lower(btrim(m.name)) = lower(v_preset_name)
    order by m.created_at desc, m.id
    limit 1;

    -- 被合并商家已不存在时整个事务回滚，不留下刚添加的预设商家。
    if not public.merge_merchants(
        p_ledger_id, p_source_merchant_id, v_target_id, p_name
    ) then
        raise exception 'merchant_merge_failed'
            using detail = 'merchant_merge_failed';
    end if;
    return true;
end;
$$;

revoke all on function public.merge_merchant_into_preset(uuid, uuid, jsonb, text)
    from public, anon, service_role;
grant execute on function public.merge_merchant_into_preset(uuid, uuid, jsonb, text)
    to authenticated;

comment on function public.merge_merchant_into_preset(uuid, uuid, jsonb, text) is
    '同事务按预设添加商家并把已有商家合并过去（#1250）。';
