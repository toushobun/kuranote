-- #1257：小分类移到其他大分类、合并两个小分类。

-- 合并小分类时，退款/报销关联明细也要随小分类一起改分类：
-- 在受控关联编辑标志中加入 kuranote.category_merge_flow（只由 merge_categories 在事务内打开）。
CREATE OR REPLACE FUNCTION "public"."validate_linked_transaction_item_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_is_reimbursement_target boolean;
    v_is_reimbursement_income boolean;
    v_is_refund_target boolean;
    v_is_refund_income boolean;
    v_new_category_type text;
    v_controlled_link_edit boolean :=
        coalesce(current_setting('kuranote.income_link_edit_flow', true) = 'on', false)
        or coalesce(
            current_setting('kuranote.reimbursement_link_flow', true) = 'on',
            false
        )
        or coalesce(
            current_setting('kuranote.category_merge_flow', true) = 'on',
            false
        );
begin
    select
        exists (
            select 1
            from public.transaction_item_reimbursement_link link
            where link.ledger_id = old.ledger_id
              and link.target_expense_item_id = old.id
        ),
        exists (
            select 1
            from public.transaction_item_reimbursement_link link
            where link.ledger_id = old.ledger_id
              and link.reimbursement_income_item_id = old.id
        ),
        exists (
            select 1
            from public.transaction_item_refund_link link
            where link.ledger_id = old.ledger_id
              and link.refunded_item_id = old.id
        ),
        exists (
            select 1
            from public.transaction_item_refund_link link
            where link.ledger_id = old.ledger_id
              and link.refund_income_item_id = old.id
        )
    into
        v_is_reimbursement_target,
        v_is_reimbursement_income,
        v_is_refund_target,
        v_is_refund_income;

    if tg_op = 'DELETE' then
        if v_is_reimbursement_target
           or v_is_reimbursement_income
           or v_is_refund_target
           or v_is_refund_income then
            raise exception 'linked_transaction_edit_forbidden'
                using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
        end if;
        return old;
    end if;

    if new.amount is not distinct from old.amount
       and new.category_id is not distinct from old.category_id then
        return new;
    end if;

    if not (
        old.special_status is not null
        or v_is_reimbursement_target
        or v_is_reimbursement_income
        or v_is_refund_target
        or v_is_refund_income
    ) then
        return new;
    end if;

    -- 只有仍存在关联的明细需要受控解锁；仅保留待报销标记但已无关联的母项
    -- 继续允许普通金额编辑，special_status 本身仍由专用状态触发器保护。
    if (v_is_reimbursement_target
        or v_is_reimbursement_income
        or v_is_refund_target
        or v_is_refund_income)
       and not v_controlled_link_edit then
        raise exception 'linked_transaction_edit_forbidden'
            using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
    end if;

    if new.category_id is distinct from old.category_id then
        select c.type
        into v_new_category_type
        from public.category c
        where c.id = new.category_id
          and c.ledger_id = new.ledger_id
          and c.is_archived = false
          and c.parent_id is not null;

        if v_new_category_type is null then
            raise exception 'category_invalid'
                using errcode = '22023', detail = 'category_invalid';
        end if;

        if (old.special_status is not null
            or v_is_reimbursement_target
            or v_is_refund_target)
           and v_new_category_type is distinct from 'expense' then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end if;

        if (v_is_reimbursement_income or v_is_refund_income)
           and v_new_category_type is distinct from 'income' then
            raise exception 'income_link_category_invalid'
                using errcode = '22023', detail = 'income_link_category_invalid';
        end if;
    end if;

    return new;
end;
$$;

-- 已报销明细的分类改写同样需要受控放行（合并只改分类，不改报销状态）。
CREATE OR REPLACE FUNCTION public.validate_transaction_item_special_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $$
declare
    v_category_type text;
    v_special_status_enabled boolean;
    v_has_active_reimbursement_link boolean;
    v_is_controlled_transition boolean;
    v_remaining_amount numeric;
begin
    if new.special_status is not null then
        select l.transaction_item_special_status_enabled
        into v_special_status_enabled
        from public.ledger l
        where l.id = new.ledger_id
        for update;

        if v_special_status_enabled is distinct from true then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end if;
    end if;

    v_is_controlled_transition :=
        tg_op = 'UPDATE'
        and current_user = 'postgres'
        and (
            current_setting('kuranote.income_link_edit_flow', true)
                is not distinct from 'on'
            or current_setting('kuranote.reimbursement_link_flow', true)
                is not distinct from 'on'
            or current_setting('kuranote.category_merge_flow', true)
                is not distinct from 'on'
        );

    if tg_op = 'UPDATE'
       and old.special_status is not null
       and new.special_status is null then
        select exists (
            select 1
            from public.transaction_item_reimbursement_link link
            join public.transaction_item reimbursement_income
              on reimbursement_income.id = link.reimbursement_income_item_id
             and reimbursement_income.ledger_id = link.ledger_id
            join public.transaction_record reimbursement_record
              on reimbursement_record.id =
                 reimbursement_income.transaction_record_id
             and reimbursement_record.ledger_id = reimbursement_income.ledger_id
            where link.ledger_id = new.ledger_id
              and link.target_expense_item_id = new.id
              and reimbursement_record.status = 'active'
        ) into v_has_active_reimbursement_link;

        if v_has_active_reimbursement_link then
            raise exception 'reimbursement_link_exists'
                using errcode = 'P0001', detail = 'reimbursement_link_exists';
        end if;

        return new;
    end if;

    if tg_op = 'UPDATE'
       and old.special_status in ('reimbursed', 'reimbursement_surplus')
       and new.special_status is distinct from old.special_status
       and not v_is_controlled_transition then
        raise exception 'reimbursed_transition_forbidden'
            using errcode = '42501', detail = 'reimbursed_transition_forbidden';
    end if;

    if new.special_status is null then
        return new;
    end if;

    select c.type into v_category_type
    from public.category c
    where c.id = new.category_id
      and c.ledger_id = new.ledger_id;

    if v_category_type is distinct from 'expense' then
        raise exception 'special_status_invalid'
            using errcode = '22023', detail = 'special_status_invalid';
    end if;

    if tg_op = 'UPDATE'
       and old.special_status is null
       and new.special_status = 'pending_reimbursement' then
        v_remaining_amount :=
            public.calculate_transaction_item_remaining_offset_amount(
                new.ledger_id,
                new.id
            );
        new.special_status := case
            when v_remaining_amount > 0
            then 'pending_reimbursement'::public.transaction_item_special_status
            else 'reimbursed'::public.transaction_item_special_status
        end;
        return new;
    end if;

    if new.special_status = 'pending_reimbursement' then
        return new;
    end if;

    if tg_op = 'INSERT'
       or old.special_status is null
       or old.special_status not in (
           'pending_reimbursement',
           'reimbursed',
           'reimbursement_surplus'
       )
       or not v_is_controlled_transition then
        raise exception 'reimbursed_transition_forbidden'
            using errcode = '42501', detail = 'reimbursed_transition_forbidden';
    end if;

    return new;
end;
$$;

-- 把小分类移到同类型的另一个大分类下，并按提交顺序保存目标大分类下的小分类排序。
create function public.move_category_to_parent(
    p_ledger_id uuid,
    p_category_id uuid,
    p_parent_id uuid,
    p_category_ids uuid[]
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_user_id uuid := auth.uid();
    v_category public.category%rowtype;
    v_parent public.category%rowtype;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;
    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    -- 与 reorder_categories 相同的表锁，防止移动与新增、归档、排序互相穿插。
    lock table public.category in share row exclusive mode;

    select * into v_category
    from public.category c
    where c.id = p_category_id
      and c.ledger_id = p_ledger_id
      and c.is_archived = false
      and c.parent_id is not null
    for update;
    if not found then
        raise exception 'category_invalid'
            using errcode = '22023', detail = 'category_invalid';
    end if;
    if v_category.system_key is not null then
        raise exception 'category_system_locked'
            using errcode = '22023', detail = 'category_system_locked';
    end if;

    select * into v_parent
    from public.category c
    where c.id = p_parent_id
      and c.ledger_id = p_ledger_id
      and c.is_archived = false
      and c.parent_id is null
      and c.type = v_category.type;
    if not found or v_parent.id = v_category.parent_id then
        raise exception 'category_parent_invalid'
            using errcode = '22023', detail = 'category_parent_invalid';
    end if;
    if v_parent.system_key is not null then
        raise exception 'category_system_parent_locked'
            using errcode = '22023', detail = 'category_system_parent_locked';
    end if;

    if exists (
        select 1
        from public.category c
        where c.ledger_id = p_ledger_id
          and c.parent_id = p_parent_id
          and c.is_archived = false
          and lower(c.name) = lower(v_category.name)
    ) then
        raise exception 'category_name_conflict'
            using errcode = '23505', detail = 'category_name_conflict';
    end if;

    update public.category c
    set parent_id = p_parent_id,
        updated_by = v_user_id
    where c.id = p_category_id;

    -- 目标大分类下的完整排序沿用排序 RPC 的校验（提交集合必须与移动后的同级一致）。
    return public.reorder_categories(
        p_ledger_id, v_category.type, p_parent_id, p_category_ids
    );
end;
$$;

revoke all on function public.move_category_to_parent(uuid, uuid, uuid, uuid[])
    from public, anon, service_role;
grant execute on function public.move_category_to_parent(uuid, uuid, uuid, uuid[])
    to authenticated;

comment on function public.move_category_to_parent(uuid, uuid, uuid, uuid[]) is
    '同事务把小分类移到同类型的其他大分类下，并保存目标大分类下的小分类排序。';

-- 合并两个小分类：被合并方的有效记录明细改到保留方，被合并方归档。
-- 已删除记录的明细保留原分类（与归档分类的处理一致）。
create function public.merge_categories(
    p_ledger_id uuid,
    p_keep_category_id uuid,
    p_remove_category_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_user_id uuid := auth.uid();
    v_keep public.category%rowtype;
    v_remove public.category%rowtype;
    v_locked integer;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;
    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;
    if p_keep_category_id is null
       or p_remove_category_id is null
       or p_keep_category_id = p_remove_category_id then
        raise exception 'category_merge_invalid'
            using errcode = '22023', detail = 'category_merge_invalid';
    end if;

    -- 按 id 顺序锁住两边，避免两个方向同时合并时互相等待。
    select count(*) into v_locked
    from (
        select c.id from public.category c
        where c.ledger_id = p_ledger_id
          and c.is_archived = false
          and c.parent_id is not null
          and c.id in (p_keep_category_id, p_remove_category_id)
        order by c.id
        for update
    ) locked;
    if v_locked <> 2 then return false; end if;

    select * into v_keep from public.category where id = p_keep_category_id;
    select * into v_remove from public.category where id = p_remove_category_id;

    if v_keep.system_key is not null or v_remove.system_key is not null then
        raise exception 'category_system_locked'
            using errcode = '22023', detail = 'category_system_locked';
    end if;
    if v_keep.type <> v_remove.type then
        raise exception 'category_merge_invalid'
            using errcode = '22023', detail = 'category_merge_invalid';
    end if;

    perform set_config('kuranote.category_merge_flow', 'on', true);

    update public.transaction_item ti
    set category_id = p_keep_category_id,
        updated_by = v_user_id
    from public.transaction_record tr
    where ti.ledger_id = p_ledger_id
      and ti.category_id = p_remove_category_id
      and tr.id = ti.transaction_record_id
      and tr.ledger_id = ti.ledger_id
      and tr.status = 'active';

    perform set_config('kuranote.category_merge_flow', 'off', true);

    update public.category c
    set is_archived = true,
        archived_at = now(),
        archived_by = v_user_id,
        updated_by = v_user_id
    where c.id = p_remove_category_id;

    return true;
end;
$$;

revoke all on function public.merge_categories(uuid, uuid, uuid)
    from public, anon, service_role;
grant execute on function public.merge_categories(uuid, uuid, uuid)
    to authenticated;

comment on function public.merge_categories(uuid, uuid, uuid) is
    '同事务合并两个小分类：有效记录明细改到保留方，被合并方归档。';

-- 合并小分类选择对象时用：各小分类的有效记录笔数（RLS 按调用者权限过滤）。
create function public.list_category_record_counts(p_ledger_id uuid)
returns table (category_id uuid, record_count integer)
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $$
    select ti.category_id, count(distinct ti.transaction_record_id)::integer
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
    where ti.ledger_id = p_ledger_id
      and tr.status = 'active'
      and ti.category_id is not null
    group by ti.category_id;
$$;

revoke all on function public.list_category_record_counts(uuid)
    from public, anon, service_role;
grant execute on function public.list_category_record_counts(uuid)
    to authenticated;

comment on function public.list_category_record_counts(uuid) is
    '合并小分类选择对象时显示的各小分类有效记录笔数。';
