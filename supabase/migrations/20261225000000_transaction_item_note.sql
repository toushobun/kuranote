-- #1417 记账明细备注：新增 / 修改记录与关联编辑保存每条明细的 note（空白存 null）。
-- 只改写入 note 的位置，其余逻辑与当前定义相同。

create function public.transaction_item_payload_note(p_item jsonb)
returns text language sql immutable
set search_path = pg_catalog, pg_temp
as $$
    select nullif(btrim(p_item ->> 'note'), '');
$$;
-- 只在记账 RPC（security definer）内部使用。
revoke all on function public.transaction_item_payload_note(jsonb)
    from public, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION "public"."create_transaction_locked_impl"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid" DEFAULT NULL::"uuid", "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_transaction_record_id uuid;
    v_transaction_item_id uuid;
    v_user_id uuid := auth.uid();
    v_item jsonb;
    v_item_amount numeric(14,2);
    v_item_category_id uuid;
    v_item_category_type text;
    v_item_special_status public.transaction_item_special_status;
    v_sort_order integer := 0;
    v_transaction_item_ids uuid[] := array[]::uuid[];
    v_item_payloads jsonb[] := array[]::jsonb[];
    v_item_index integer;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    if p_type not in ('expense', 'income', 'normal') then
        raise exception 'transaction_type_invalid' using errcode = '22023';
    end if;

    if p_transaction_at is null then
        raise exception 'transaction_at_invalid' using errcode = '22023';
    end if;

    if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
        raise exception 'items_invalid' using errcode = '22023';
    end if;

    -- 写明细前先校验付款账户（属于本账本且未归档），保持原有的报错顺序。
    perform public.transaction_payment_account_ids(p_ledger_id, p_payments);

    if p_merchant_id is not null and not exists (
        select 1 from public.merchant m
        where m.id = p_merchant_id
          and m.ledger_id = p_ledger_id
          and m.is_archived = false
    ) then
        raise exception 'merchant_invalid' using errcode = '22023';
    end if;

    insert into public.transaction_record (
        ledger_id, type, status, transaction_at, merchant_id, title, note,
        created_by, updated_by
    ) values (
        p_ledger_id, 'normal', 'active', p_transaction_at, p_merchant_id, null,
        p_note, v_user_id, v_user_id
    ) returning id into v_transaction_record_id;

    for v_item in select * from jsonb_array_elements(p_items)
    loop
        begin
            v_item_amount := (v_item ->> 'amount')::numeric(14,2);
            v_item_category_id := (v_item ->> 'categoryId')::uuid;
            v_item_special_status := nullif(v_item ->> 'specialStatus', '')::public.transaction_item_special_status;
        exception when invalid_text_representation then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end;

        if v_item_amount is null or v_item_amount < 0
           or v_item_amount <> round(v_item_amount, 2) then
            raise exception 'amount_invalid' using errcode = '22023';
        end if;

        select c.type into v_item_category_type
        from public.category c
        where c.id = v_item_category_id
          and c.ledger_id = p_ledger_id
          and c.is_archived = false
          and c.parent_id is not null
          and c.type in ('expense', 'income');

        if v_item_category_type is null then
            raise exception 'category_invalid' using errcode = '22023';
        end if;

        if v_item_special_status = 'reimbursed'
           or (v_item_special_status = 'pending_reimbursement'
               and v_item_category_type <> 'expense') then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end if;

        insert into public.transaction_item (
            ledger_id, transaction_record_id, category_id, amount,
            discount_amount, balance_delta, note, sort_order, special_status,
            created_by, updated_by
        ) values (
            p_ledger_id, v_transaction_record_id, v_item_category_id, v_item_amount, 0, null,
            public.transaction_item_payload_note(v_item),
            v_sort_order, v_item_special_status, v_user_id, v_user_id
        ) returning id into v_transaction_item_id;

        v_transaction_item_ids := array_append(v_transaction_item_ids, v_transaction_item_id);
        v_item_payloads := array_append(v_item_payloads, v_item);
        v_sort_order := v_sort_order + 1;
    end loop;

    -- 关联的币种校验读取付款账户，所以先写付款明细（并更新余额），再建立关联。
    perform public.replace_transaction_payments(
        p_ledger_id,
        v_transaction_record_id,
        p_payments,
        v_user_id
    );

    for v_item_index in 1..coalesce(array_length(v_transaction_item_ids, 1), 0)
    loop
        perform public.apply_transaction_item_links(
            p_ledger_id,
            v_transaction_item_ids[v_item_index],
            v_item_payloads[v_item_index],
            v_user_id
        );
    end loop;

    set constraints public.validate_transaction_record_payments immediate;
    set constraints public.validate_transaction_record_payments deferred;

    return v_transaction_record_id;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."update_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_record public.transaction_record;
    v_existing_item public.transaction_item;
    v_existing_item_ids uuid[] := array[]::uuid[];
    v_used_item_ids uuid[] := array[]::uuid[];
    v_transaction_item_ids uuid[] := array[]::uuid[];
    v_item_payloads jsonb[] := array[]::jsonb[];
    v_item jsonb;
    v_item_index integer;
    v_item_count integer;
    v_item_amount numeric(14,2);
    v_item_category_id uuid;
    v_item_category_type text;
    v_item_special_status public.transaction_item_special_status;
    v_transaction_item_id uuid;
    v_sort_order integer := 0;
    v_is_income_link_edit_request boolean;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    if p_type not in ('expense', 'income', 'normal') then
        raise exception 'transaction_type_invalid' using errcode = '22023';
    end if;

    if p_transaction_at is null then
        raise exception 'transaction_at_invalid' using errcode = '22023';
    end if;

    if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
        raise exception 'items_invalid' using errcode = '22023';
    end if;

    v_is_income_link_edit_request := p_type = 'income';

    -- 写明细前先校验付款账户（属于本账本且未归档），保持原有的报错顺序。
    perform public.transaction_payment_account_ids(p_ledger_id, p_payments);

    if p_merchant_id is not null and not exists (
        select 1 from public.merchant m
        where m.id = p_merchant_id
          and m.ledger_id = p_ledger_id
          and m.is_archived = false
    ) then
        raise exception 'merchant_invalid' using errcode = '22023';
    end if;

    select * into v_record
    from public.transaction_record tr
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type = 'normal'
    for update;

    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    -- 目标支出始终冻结；收入侧只有受控编辑流程可以先清空关联再编辑。
    if exists (
        select 1
        from public.transaction_item ti
        where ti.transaction_record_id = p_transaction_record_id
          and ti.ledger_id = p_ledger_id
          and (
              ti.special_status = 'reimbursed'
              or exists (
                  select 1
                  from public.transaction_item_reimbursement_link link
                  where link.ledger_id = ti.ledger_id
                    and link.target_expense_item_id = ti.id
              )
              or exists (
                  select 1
                  from public.transaction_item_refund_link link
                  where link.ledger_id = ti.ledger_id
                    and link.refunded_item_id = ti.id
              )
              or (
                  not v_is_income_link_edit_request
                  and (
                      exists (
                          select 1
                          from public.transaction_item_reimbursement_link link
                          where link.ledger_id = ti.ledger_id
                            and link.reimbursement_income_item_id = ti.id
                      )
                      or exists (
                          select 1
                          from public.transaction_item_refund_link link
                          where link.ledger_id = ti.ledger_id
                            and link.refund_income_item_id = ti.id
                      )
                  )
              )
          )
    ) then
        raise exception 'linked_transaction_edit_forbidden'
            using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
    end if;

    for v_existing_item in
        select * from public.transaction_item ti
        where ti.transaction_record_id = p_transaction_record_id
          and ti.ledger_id = p_ledger_id
        order by ti.sort_order, ti.id
        for update
    loop
        v_existing_item_ids := array_append(
            v_existing_item_ids,
            v_existing_item.id
        );

        if exists (
            select 1
            from public.transaction_item_reimbursement_link reimbursement_link
            where reimbursement_link.ledger_id = p_ledger_id
              and reimbursement_link.reimbursement_income_item_id =
                  v_existing_item.id
        ) or exists (
            select 1
            from public.transaction_item_refund_link refund_link
            where refund_link.ledger_id = p_ledger_id
              and refund_link.refund_income_item_id = v_existing_item.id
        ) then
            perform public.clear_transaction_item_income_links(
                p_ledger_id,
                v_existing_item.id,
                v_user_id
            );
        end if;
    end loop;

    update public.transaction_record tr
    set type = 'normal',
        transaction_at = p_transaction_at,
        merchant_id = p_merchant_id,
        note = p_note,
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active';

    for v_item in select * from jsonb_array_elements(p_items)
    loop
        begin
            v_transaction_item_id := nullif(v_item ->> 'id', '')::uuid;
        exception when invalid_text_representation then
            raise exception 'items_invalid'
                using errcode = '22023', detail = 'items_invalid';
        end;

        begin
            v_item_amount := (v_item ->> 'amount')::numeric(14,2);
            v_item_category_id := (v_item ->> 'categoryId')::uuid;
            v_item_special_status := nullif(
                v_item ->> 'specialStatus',
                ''
            )::public.transaction_item_special_status;
        exception when invalid_text_representation then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end;

        if v_item_amount is null or v_item_amount < 0
           or v_item_amount <> round(v_item_amount, 2) then
            raise exception 'amount_invalid' using errcode = '22023';
        end if;

        select c.type into v_item_category_type
        from public.category c
        where c.id = v_item_category_id
          and c.ledger_id = p_ledger_id
          and c.is_archived = false
          and c.parent_id is not null
          and c.type in ('expense', 'income');

        if v_item_category_type is null then
            raise exception 'category_invalid' using errcode = '22023';
        end if;

        if v_item_special_status = 'reimbursed'
           or (v_item_special_status = 'pending_reimbursement'
               and v_item_category_type <> 'expense') then
            raise exception 'special_status_invalid'
                using errcode = '22023', detail = 'special_status_invalid';
        end if;

        if nullif(v_item ->> 'refundedItemId', '') is not null
           and v_item_category_type <> 'income' then
            raise exception 'income_link_category_invalid'
                using errcode = '22023', detail = 'income_link_category_invalid';
        end if;

        if v_transaction_item_id is not null and (
            not (v_transaction_item_id = any(v_existing_item_ids))
            or v_transaction_item_id = any(v_used_item_ids)
        ) then
            raise exception 'items_invalid'
                using errcode = '22023', detail = 'items_invalid';
        end if;

        if v_transaction_item_id is null then
            insert into public.transaction_item (
                ledger_id,
                transaction_record_id,
                category_id,
                amount,
                discount_amount,
                balance_delta,
                note,
                sort_order,
                special_status,
                created_by,
                updated_by
            ) values (
                p_ledger_id,
                p_transaction_record_id,
                v_item_category_id,
                v_item_amount,
                0,
                null,
                public.transaction_item_payload_note(v_item),
                v_sort_order,
                v_item_special_status,
                v_user_id,
                v_user_id
            ) returning id into v_transaction_item_id;
        else
            update public.transaction_item ti
            set category_id = v_item_category_id,
                amount = v_item_amount,
                discount_amount = 0,
                balance_delta = null,
                note = public.transaction_item_payload_note(v_item),
                sort_order = v_sort_order,
                special_status = v_item_special_status,
                updated_by = v_user_id,
                updated_at = now()
            where ti.id = v_transaction_item_id
              and ti.ledger_id = p_ledger_id
              and ti.transaction_record_id = p_transaction_record_id;
        end if;

        v_used_item_ids := array_append(v_used_item_ids, v_transaction_item_id);
        v_transaction_item_ids := array_append(
            v_transaction_item_ids,
            v_transaction_item_id
        );
        v_item_payloads := array_append(v_item_payloads, v_item);

        v_sort_order := v_sort_order + 1;
    end loop;

    delete from public.transaction_item ti
    where ti.transaction_record_id = p_transaction_record_id
      and ti.ledger_id = p_ledger_id
      and not (ti.id = any(v_used_item_ids));

    -- 余额只由付款明细决定：按账户差额更新；关联的币种校验读取付款账户，所以先于关联执行。
    perform public.replace_transaction_payments(
        p_ledger_id,
        p_transaction_record_id,
        p_payments,
        v_user_id
    );

    v_item_count := coalesce(array_length(v_transaction_item_ids, 1), 0);
    if v_item_count > 0 then
        for v_item_index in 1..v_item_count
        loop
            perform public.apply_transaction_item_links(
                p_ledger_id,
                v_transaction_item_ids[v_item_index],
                v_item_payloads[v_item_index],
                v_user_id
            );
        end loop;
    end if;

    set constraints public.validate_transaction_record_payments immediate;
    set constraints public.validate_transaction_record_payments deferred;

    return p_transaction_record_id;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_sibling_items" "jsonb" DEFAULT NULL::"jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_item jsonb;
    v_transaction_item_id uuid;
    v_expected_updated_at timestamptz;
    v_amount numeric;
    v_record_updated_at timestamptz;
    v_category_id uuid;
    v_old_refund_target uuid;
    v_old_reimbursement_target uuid;
    v_new_refund_target uuid;
    v_new_reimbursement_target uuid;
    v_new_target uuid;
    v_target_currency text;
    v_source_currency text;
    v_target_category_type text;
    v_target_status public.transaction_item_special_status;
    v_lock_item_ids uuid[];
    v_manual_target uuid;
    v_sibling_ids uuid[] := array[]::uuid[];
    v_sibling_payloads jsonb[] := array[]::jsonb[];
    v_sibling_index integer;
    v_sort_order integer;
    v_special_status public.transaction_item_special_status;
    v_category_type text;
begin
    if v_user_id is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_mutate_transaction(
        p_ledger_id,
        p_transaction_record_id
    ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if p_transaction_at is null then
        raise exception 'transaction_at_invalid'
            using errcode = '22023', detail = 'transaction_at_invalid';
    end if;

    if p_note is not null and char_length(p_note) > 2000 then
        raise exception 'note_too_long'
            using errcode = '22023', detail = 'note_too_long';
    end if;

    if jsonb_typeof(p_item_updates) is distinct from 'array'
       or (p_sibling_items is not null
           and jsonb_typeof(p_sibling_items) is distinct from 'array') then
        raise exception 'linked_edit_items_invalid'
            using errcode = '22023', detail = 'linked_edit_items_invalid';
    end if;

    if p_merchant_id is not null and (
        not exists (
            select 1
            from public.merchant m
            where m.id = p_merchant_id
              and m.ledger_id = p_ledger_id
              and m.is_archived = false
        )
        and not exists (
            select 1
            from public.transaction_record tr
            where tr.id = p_transaction_record_id
              and tr.ledger_id = p_ledger_id
              and tr.status = 'active'
              and tr.type = 'normal'
              and tr.merchant_id = p_merchant_id
        )
    ) then
        raise exception 'merchant_invalid'
            using errcode = '22023', detail = 'merchant_invalid';
    end if;

    -- 锁顺序：ledger → record（并校验记录版本）→ 明细 / 关联目标 → 账户（付款替换内）。
    perform 1
    from public.ledger ledger_row
    where ledger_row.id = p_ledger_id
    for update;

    select tr.updated_at
    into v_record_updated_at
    from public.transaction_record tr
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type = 'normal'
    for update;

    if not found then
        raise exception 'transaction_not_found'
            using errcode = '22023', detail = 'transaction_not_found';
    end if;

    -- 未提交记录版本时（直接调用 RPC）只做明细级版本校验。
    if p_expected_record_updated_at is not null
       and v_record_updated_at is distinct from p_expected_record_updated_at then
        raise exception 'transaction_item_version_conflict'
            using errcode = 'P0001', detail = 'transaction_item_version_conflict';
    end if;

    -- 一次性按 UUID 顺序锁定全部收入明细与新旧原支出，不能逐笔按选择顺序加锁。
    -- 下层 update_linked_transaction_item 会再次取同一批锁，避免多笔互相交叉死锁。
    begin
        select array_agg(distinct item_id order by item_id)
        into v_lock_item_ids
        from (
            select nullif(entry.value ->> 'transactionItemId', '')::uuid as item_id
            from pg_catalog.jsonb_array_elements(p_item_updates) entry
            union all
            select nullif(entry.value ->> 'refundedItemId', '')::uuid
            from pg_catalog.jsonb_array_elements(p_item_updates) entry
            union all
            select nullif(entry.value ->> 'reimbursementItemId', '')::uuid
            from pg_catalog.jsonb_array_elements(p_item_updates) entry
            union all
            select link.refunded_item_id
            from public.transaction_item_refund_link link
            where link.ledger_id = p_ledger_id
              and link.refund_income_item_id in (
                  select nullif(entry.value ->> 'transactionItemId', '')::uuid
                  from pg_catalog.jsonb_array_elements(p_item_updates) entry
              )
            union all
            select link.target_expense_item_id
            from public.transaction_item_reimbursement_link link
            where link.ledger_id = p_ledger_id
              and link.reimbursement_income_item_id in (
                  select nullif(entry.value ->> 'transactionItemId', '')::uuid
                  from pg_catalog.jsonb_array_elements(p_item_updates) entry
              )
        ) ids
        where item_id is not null;
    exception when invalid_text_representation then
        raise exception 'linked_edit_items_invalid'
            using errcode = '22023', detail = 'linked_edit_items_invalid';
    end;

    perform 1
    from public.transaction_item ti
    where ti.ledger_id = p_ledger_id
      and ti.id = any(coalesce(v_lock_item_ids, array[]::uuid[]))
    order by ti.id
    for update;

    for v_item in
        select value
        from pg_catalog.jsonb_array_elements(p_item_updates)
        order by value ->> 'transactionItemId'
    loop
        if jsonb_typeof(v_item) is distinct from 'object' then
            raise exception 'linked_edit_items_invalid'
                using errcode = '22023', detail = 'linked_edit_items_invalid';
        end if;

        begin
            v_transaction_item_id :=
                nullif(v_item ->> 'transactionItemId', '')::uuid;
            v_expected_updated_at :=
                nullif(v_item ->> 'expectedUpdatedAt', '')::timestamptz;
            v_amount := nullif(v_item ->> 'amount', '')::numeric;
            v_category_id := nullif(v_item ->> 'categoryId', '')::uuid;
            v_new_refund_target := nullif(v_item ->> 'refundedItemId', '')::uuid;
            v_new_reimbursement_target :=
                nullif(v_item ->> 'reimbursementItemId', '')::uuid;
        exception
            when invalid_text_representation
                or invalid_datetime_format
                or datetime_field_overflow
                or numeric_value_out_of_range
            then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
        end;

        if v_transaction_item_id is null
           or v_expected_updated_at is null
           or v_amount is null
           or v_category_id is null then
            raise exception 'linked_edit_items_invalid'
                using errcode = '22023', detail = 'linked_edit_items_invalid';
        end if;

        -- 只有原关联类型相同、目标非空的收入明细才能改选；拒绝解除和跨类型切换。
        v_old_refund_target := null;
        v_old_reimbursement_target := null;
        v_new_target := null;
        select link.refunded_item_id into v_old_refund_target
        from public.transaction_item_refund_link link
        where link.ledger_id = p_ledger_id
          and link.refund_income_item_id = v_transaction_item_id;
        select link.target_expense_item_id into v_old_reimbursement_target
        from public.transaction_item_reimbursement_link link
        where link.ledger_id = p_ledger_id
          and link.reimbursement_income_item_id = v_transaction_item_id;

        if v_item ? 'refundedItemId' then
            if v_old_refund_target is null or v_new_refund_target is null
               or v_item ? 'reimbursementItemId' then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
            end if;
            if v_new_refund_target is distinct from v_old_refund_target then
                v_new_target := v_new_refund_target;
            end if;
        elsif v_item ? 'reimbursementItemId' then
            if v_old_reimbursement_target is null or v_new_reimbursement_target is null then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
            end if;
            if v_new_reimbursement_target is distinct from v_old_reimbursement_target then
                v_new_target := v_new_reimbursement_target;
            end if;
        end if;

        if v_new_target is not null then
            select c.type,
                   public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id),
                   ti.special_status
            into v_target_category_type, v_target_currency, v_target_status
            from public.transaction_item ti
            join public.transaction_record tr
              on tr.id = ti.transaction_record_id
             and tr.ledger_id = ti.ledger_id
             and tr.status = 'active'
            join public.category c
              on c.id = ti.category_id and c.ledger_id = ti.ledger_id
            where ti.ledger_id = p_ledger_id and ti.id = v_new_target;

            v_source_currency := public.transaction_record_currency(
                p_ledger_id, p_transaction_record_id
            );
            if not found or v_target_category_type is distinct from 'expense' then
                raise exception 'linked_edit_target_invalid'
                    using errcode = '22023', detail = 'linked_edit_target_invalid';
            end if;
            if public.exchange_rate_on(v_source_currency, v_target_currency, public.transaction_record_local_date(p_transaction_at)) is null then
                raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
            end if;
            if v_old_reimbursement_target is not null
               and v_target_status not in (
                   'pending_reimbursement', 'reimbursed', 'reimbursement_surplus'
               ) then
                raise exception 'linked_edit_target_invalid'
                    using errcode = '22023', detail = 'linked_edit_target_invalid';
            end if;
        end if;

        perform public.update_linked_transaction_item(
            p_ledger_id,
            p_transaction_record_id,
            v_transaction_item_id,
            v_expected_updated_at,
            v_amount,
            v_category_id
        );

        -- 已关联明细的备注不影响金额与关联，单独写入。
        update public.transaction_item ti
        set note = public.transaction_item_payload_note(v_item)
        where ti.id = v_transaction_item_id
          and ti.ledger_id = p_ledger_id
          and ti.note is distinct from public.transaction_item_payload_note(v_item);

        if v_new_target is not null then
            -- 原有链接保持同一收入明细，仅原支出对象改变。
            -- 链接表没有自动重算两个原支出状态的 UPDATE 触发器，
            -- 必须显式重算旧、新目标；业务净额由 offset 视图按新链接计算。
            if v_old_refund_target is not null then
                update public.transaction_item_refund_link link
                set refunded_item_id = v_new_target
                where link.ledger_id = p_ledger_id
                  and link.refund_income_item_id = v_transaction_item_id;
            else
                update public.transaction_item_reimbursement_link link
                set target_expense_item_id = v_new_target
                where link.ledger_id = p_ledger_id
                  and link.reimbursement_income_item_id = v_transaction_item_id;
            end if;

            -- 失去本次核销的旧原支出可能由已报销退回待报销；
            -- 新原支出可能由待报销变为已报销或核销结余。
            perform public.recalculate_transaction_item_settlement_status(
                p_ledger_id, coalesce(v_old_refund_target, v_old_reimbursement_target)
            );
            perform public.recalculate_transaction_item_settlement_status(
                p_ledger_id, v_new_target
            );
        end if;
    end loop;

    -- 未关联明细（#1227）：提交 p_sibling_items 时按整组替换本记录全部未关联明细（新增 / 修改 / 删除）。
    -- 关联明细（退款 / 报销收入，以及被抵消的原支出）只能经上面的受控更新，不能出现在这里，也不会被删除。
    if p_sibling_items is not null then
        for v_item in
            select value from pg_catalog.jsonb_array_elements(p_sibling_items)
        loop
            if jsonb_typeof(v_item) is distinct from 'object' then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
            end if;

            begin
                v_transaction_item_id := nullif(v_item ->> 'id', '')::uuid;
                v_amount := nullif(v_item ->> 'amount', '')::numeric;
                v_category_id := nullif(v_item ->> 'categoryId', '')::uuid;
                v_sort_order := nullif(v_item ->> 'sortOrder', '')::integer;
                v_special_status := nullif(
                    v_item ->> 'specialStatus', ''
                )::public.transaction_item_special_status;
            exception
                when invalid_text_representation or numeric_value_out_of_range then
                    raise exception 'linked_edit_items_invalid'
                        using errcode = '22023', detail = 'linked_edit_items_invalid';
            end;

            if v_category_id is null or v_sort_order is null then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
            end if;

            if v_amount is null or v_amount < 0
               or v_amount <> round(v_amount, 2) then
                raise exception 'amount_invalid'
                    using errcode = '22023', detail = 'amount_invalid';
            end if;

            if v_transaction_item_id is not null and (
                v_transaction_item_id = any(v_sibling_ids)
                or exists (
                    select 1
                    from pg_catalog.jsonb_array_elements(p_item_updates) entry
                    where entry.value ->> 'transactionItemId' = v_transaction_item_id::text
                )
                or not exists (
                    select 1
                    from public.transaction_item ti
                    where ti.id = v_transaction_item_id
                      and ti.ledger_id = p_ledger_id
                      and ti.transaction_record_id = p_transaction_record_id
                )
                or exists (
                    select 1 from public.transaction_item_refund_link link
                    where link.ledger_id = p_ledger_id
                      and v_transaction_item_id in (link.refund_income_item_id, link.refunded_item_id)
                )
                or exists (
                    select 1 from public.transaction_item_reimbursement_link link
                    where link.ledger_id = p_ledger_id
                      and v_transaction_item_id in (
                          link.reimbursement_income_item_id, link.target_expense_item_id
                      )
                )
            ) then
                raise exception 'linked_edit_items_invalid'
                    using errcode = '22023', detail = 'linked_edit_items_invalid';
            end if;

            -- 已归档分类只允许原样保留在已有明细上。
            v_category_type := null;
            select c.type
            into v_category_type
            from public.category c
            where c.id = v_category_id
              and c.ledger_id = p_ledger_id
              and c.parent_id is not null
              and c.type in ('expense', 'income')
              and (
                  c.is_archived = false
                  or exists (
                      select 1
                      from public.transaction_item ti
                      where ti.id = v_transaction_item_id
                        and ti.ledger_id = p_ledger_id
                        and ti.category_id = v_category_id
                  )
              );

            if v_category_type is null then
                raise exception 'category_invalid'
                    using errcode = '22023', detail = 'category_invalid';
            end if;

            -- 结清类状态由关联计算派生，未关联明细只能新设「待报销」或原样保留。
            if v_special_status is not null and (
                v_category_type <> 'expense'
                or (
                    v_special_status <> 'pending_reimbursement'
                    and v_special_status is distinct from (
                        select ti.special_status
                        from public.transaction_item ti
                        where ti.id = v_transaction_item_id
                          and ti.ledger_id = p_ledger_id
                    )
                )
            ) then
                raise exception 'special_status_invalid'
                    using errcode = '22023', detail = 'special_status_invalid';
            end if;

            if v_transaction_item_id is null then
                insert into public.transaction_item (
                    ledger_id,
                    transaction_record_id,
                    category_id,
                    amount,
                    discount_amount,
                    balance_delta,
                    note,
                    sort_order,
                    special_status,
                    created_by,
                    updated_by
                ) values (
                    p_ledger_id,
                    p_transaction_record_id,
                    v_category_id,
                    v_amount,
                    0,
                    null,
                    public.transaction_item_payload_note(v_item),
                    v_sort_order,
                    v_special_status,
                    v_user_id,
                    v_user_id
                ) returning id into v_transaction_item_id;
            else
                update public.transaction_item ti
                set category_id = v_category_id,
                    amount = v_amount,
                    discount_amount = 0,
                    balance_delta = null,
                    note = public.transaction_item_payload_note(v_item),
                    sort_order = v_sort_order,
                    special_status = v_special_status,
                    updated_by = v_user_id,
                    updated_at = now()
                where ti.id = v_transaction_item_id
                  and ti.ledger_id = p_ledger_id
                  and ti.transaction_record_id = p_transaction_record_id;
            end if;

            v_sibling_ids := array_append(v_sibling_ids, v_transaction_item_id);
            v_sibling_payloads := array_append(v_sibling_payloads, v_item);
        end loop;

        delete from public.transaction_item ti
        where ti.ledger_id = p_ledger_id
          and ti.transaction_record_id = p_transaction_record_id
          and not (ti.id = any(v_sibling_ids))
          and not exists (
              select 1
              from pg_catalog.jsonb_array_elements(p_item_updates) entry
              where entry.value ->> 'transactionItemId' = ti.id::text
          )
          and not exists (
              select 1 from public.transaction_item_refund_link link
              where link.ledger_id = p_ledger_id
                and ti.id in (link.refund_income_item_id, link.refunded_item_id)
          )
          and not exists (
              select 1 from public.transaction_item_reimbursement_link link
              where link.ledger_id = p_ledger_id
                and ti.id in (link.reimbursement_income_item_id, link.target_expense_item_id)
          );
    end if;

    -- 明细金额变化会改变 Σ明细，付款明细必须在同一事务内整组替换。
    perform public.replace_transaction_payments(
        p_ledger_id,
        p_transaction_record_id,
        p_payments,
        v_user_id
    );

    update public.transaction_record tr
    set
        transaction_at = p_transaction_at,
        merchant_id = p_merchant_id,
        note = p_note,
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type = 'normal';

    if not found then
        raise exception 'transaction_not_found'
            using errcode = '22023', detail = 'transaction_not_found';
    end if;

    -- 未关联明细上新增的退款 / 报销关联要读取付款账户币种，所以在付款替换之后建立。
    for v_sibling_index in 1..coalesce(array_length(v_sibling_ids, 1), 0)
    loop
        perform public.apply_transaction_item_links(
            p_ledger_id,
            v_sibling_ids[v_sibling_index],
            v_sibling_payloads[v_sibling_index],
            v_user_id
        );
    end loop;

    -- 更新付款与日期之后再应用结清标记，以保存后的实际抵消金额为准。
    for v_item in
        select value from pg_catalog.jsonb_array_elements(p_item_updates)
        where value ? 'manuallySettled'
        order by value ->> 'transactionItemId'
    loop
        if jsonb_typeof(v_item -> 'manuallySettled') is distinct from 'boolean' then
            raise exception 'manual_settlement_invalid' using errcode = '22023', detail = 'manual_settlement_invalid';
        end if;
        v_transaction_item_id := (v_item ->> 'transactionItemId')::uuid;
        -- 退款 / 报销收入明细作用于其原支出；本记录的支出明细作用于自身。
        select coalesce(
            (select refunded_item_id from public.transaction_item_refund_link
             where ledger_id = p_ledger_id and refund_income_item_id = v_transaction_item_id),
            (select target_expense_item_id from public.transaction_item_reimbursement_link
             where ledger_id = p_ledger_id and reimbursement_income_item_id = v_transaction_item_id),
            (select ti.id from public.transaction_item ti
             join public.category c on c.id = ti.category_id and c.ledger_id = ti.ledger_id
             where ti.ledger_id = p_ledger_id and ti.id = v_transaction_item_id
               and ti.transaction_record_id = p_transaction_record_id and c.type = 'expense')
        ) into v_manual_target;
        if v_manual_target is null then
            raise exception 'manual_settlement_invalid' using errcode = '22023', detail = 'manual_settlement_invalid';
        end if;
        -- 没有任何退款 / 报销抵消时不能手动结清。
        if (v_item ->> 'manuallySettled')::boolean and coalesce((
            select public.calculate_transaction_item_remaining_offset_amount(p_ledger_id, v_manual_target) >= ti.amount
            from public.transaction_item ti
            where ti.ledger_id = p_ledger_id and ti.id = v_manual_target
        ), true) then
            raise exception 'manual_settlement_requires_offset'
                using errcode = '22023', detail = 'manual_settlement_requires_offset';
        end if;
        perform public.apply_manual_settlement_to_expense(
            p_ledger_id, v_manual_target, (v_item ->> 'manuallySettled')::boolean, v_user_id
        );
    end loop;

    set constraints public.validate_transaction_record_payments immediate;
    set constraints public.validate_transaction_record_payments deferred;
end;
$$;
