-- #835：优惠券 / 积分抵扣。合计改小时，差额记成系统分类「优惠抵扣」的明细。
-- 优惠抵扣明细在库里一律存负数（写入时由触发器把正数转成负数），分类、商家、月度等按明细求和的统计
-- 自然把它算成负数支出；它不能被退款 / 报销、不能设特殊状态或手动结清，每笔的优惠抵扣不能超过支出。
begin;

-- 1. 系统分类「优惠抵扣」：与「税费」「手续费」相同，支出大分类、不能有小分类、名称保留。
alter table public.category drop constraint category_system_key_check;
alter table public.category add constraint category_system_key_check
  check (system_key in ('special_income','refund','reimbursement','transfer_fee','consumption_tax','discount'));
CREATE OR REPLACE FUNCTION "public"."guard_system_category"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  v_parent_key text;
  v_normalized_name text;
  v_allow_system_write boolean :=
    current_user = 'postgres'
    and current_setting('app.allow_system_category_write', true) = 'true';
begin
  if tg_op = 'DELETE' then
    -- 删除整个账本由既有的受控 RPC 执行，不能被系统分类防线阻断。
    if public.ledger_deletion_allows_delete(old.ledger_id) then
      return old;
    end if;
    if old.system_key is not null then
      raise exception 'category_system_locked'
        using errcode = '22023', detail = 'category_system_locked';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.system_key is not null then
    -- 排序可以改变，但系统分类的身份、名称、图标及归档等业务字段不可改变。
    if (to_jsonb(new) - array['sort_order', 'updated_at', 'updated_by'])
       is distinct from
       (to_jsonb(old) - array['sort_order', 'updated_at', 'updated_by']) then
      raise exception 'category_system_locked'
        using errcode = '22023', detail = 'category_system_locked';
    end if;
    return new;
  end if;

  if new.system_key is not null and not v_allow_system_write then
    raise exception 'category_system_locked'
      using errcode = '22023', detail = 'category_system_locked';
  end if;

  if new.parent_id is not null then
    select c.system_key into v_parent_key
      from public.category c
     where c.id = new.parent_id
       and c.ledger_id = new.ledger_id;
    if v_parent_key in ('transfer_fee', 'consumption_tax', 'discount') then
      raise exception 'category_system_parent_locked' using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
    if v_parent_key = 'special_income'
       and coalesce(new.system_key, '') not in ('refund', 'reimbursement') then
      raise exception 'category_system_parent_locked'
        using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
  end if;

  if new.system_key is not null then
    if (new.system_key in ('transfer_fee', 'consumption_tax', 'discount')
        and (new.type <> 'expense' or new.parent_id is not null))
       or (new.system_key not in ('transfer_fee', 'consumption_tax', 'discount') and new.type <> 'income')
       or (new.system_key = 'special_income' and new.parent_id is not null)
       or (new.system_key in ('refund', 'reimbursement')
           and (new.parent_id is null or v_parent_key is distinct from 'special_income')) then
      raise exception 'category_system_invalid'
        using errcode = '22023', detail = 'category_system_invalid';
    end if;
  else
    v_normalized_name := btrim(new.name);
    if v_normalized_name in ('特殊收入', '退款', '报销', '手续费', '税费', '优惠抵扣')
       and (tg_op = 'INSERT' or v_normalized_name is distinct from btrim(old.name)) then
      raise exception 'category_name_reserved'
        using errcode = '22023', detail = 'category_name_reserved';
    end if;
  end if;

  return new;
end;
$$;


CREATE OR REPLACE FUNCTION "public"."initialize_ledger_system_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  v_root_id uuid;
begin
  perform set_config('app.allow_system_category_write', 'true', true);

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values (
    p_ledger_id, null, 'income', '特殊收入', 'special-income', '#DBEAFE',
    'special_income', 30, p_user_id, p_user_id
  )
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  select id into strict v_root_id
    from public.category
   where ledger_id = p_ledger_id and system_key = 'special_income';

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values
    (p_ledger_id, v_root_id, 'income', '退款', 'refund', '#DBEAFE',
     'refund', 10, p_user_id, p_user_id),
    (p_ledger_id, v_root_id, 'income', '报销', 'reimbursement', '#DBEAFE',
     'reimbursement', 20, p_user_id, p_user_id)
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  insert into public.category (ledger_id,parent_id,type,name,icon_name,color,system_key,sort_order,created_by,updated_by)
  values (p_ledger_id,null,'expense','手续费','transfer-fee','#FDE68A','transfer_fee',99999,p_user_id,p_user_id)
  on conflict (ledger_id,system_key) where system_key is not null do nothing;

  insert into public.category (ledger_id,parent_id,type,name,icon_name,color,system_key,sort_order,created_by,updated_by)
  values (p_ledger_id,null,'expense','税费','tax','#FDE68A','consumption_tax',99998,p_user_id,p_user_id)
  on conflict (ledger_id,system_key) where system_key is not null do nothing;

  insert into public.category (ledger_id,parent_id,type,name,icon_name,color,system_key,sort_order,created_by,updated_by)
  values (p_ledger_id,null,'expense','优惠抵扣','coupon','#FDE68A','discount',99997,p_user_id,p_user_id)
  on conflict (ledger_id,system_key) where system_key is not null do nothing;

  perform set_config('app.allow_system_category_write', 'false', true);
end;
$$;


-- 已有账本补上「优惠抵扣」（与新账本初始化同一函数，已有的系统分类不重复建）。
-- 已有同名的用户大分类时跳过，避免撞名称唯一约束。
do $$
declare
  v_ledger record;
begin
  for v_ledger in
    select l.id, l.owner_user_id
      from public.ledger l
     where not exists (
       select 1 from public.category c
        where c.ledger_id = l.id
          and c.parent_id is null
          and c.type = 'expense'
          and c.system_key is null
          and c.is_archived = false
          and lower(c.name) = '优惠抵扣'
     )
  loop
    perform public.initialize_ledger_system_categories(v_ledger.id, v_ledger.owner_user_id);
  end loop;
end;
$$;

-- 2. 明细金额：只有「优惠抵扣」可以是负数（写入时统一转成负数），其余明细仍不能为负。
--    初始 schema 留下的 discount_amount 从未使用（恒为 0），去掉与 amount 比较的约束。
alter table public.transaction_item drop constraint transaction_item_amount_check;
alter table public.transaction_item drop constraint transaction_item_discount_not_greater_than_amount_check;

create or replace function public.guard_transaction_item_discount()
returns trigger
language plpgsql
set search_path to 'pg_catalog', 'pg_temp'
as $$
declare
  v_is_discount boolean;
begin
  select coalesce(c.system_key = 'discount', false) into v_is_discount
    from public.category c
   where c.id = new.category_id and c.ledger_id = new.ledger_id;
  v_is_discount := coalesce(v_is_discount, false);

  if v_is_discount then
    new.amount := -abs(new.amount);
    if new.special_status is not null or new.manually_settled then
      raise exception 'discount_item_invalid' using errcode = '22023', detail = 'discount_item_invalid';
    end if;
  elsif new.amount < 0 then
    raise exception 'amount_invalid' using errcode = '22023', detail = 'amount_invalid';
  end if;
  return new;
end;
$$;

create trigger guard_transaction_item_discount
  before insert or update of amount, category_id, special_status, manually_settled
  on public.transaction_item
  for each row execute function public.guard_transaction_item_discount();

-- 每笔记录的优惠抵扣合计不能超过支出合计（实付不能为负）。
create or replace function public.validate_transaction_record_discount()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'pg_temp'
as $$
declare
  v_record_id uuid := coalesce(new.transaction_record_id, old.transaction_record_id);
  v_ledger_id uuid := coalesce(new.ledger_id, old.ledger_id);
begin
  if exists (
    select 1
      from public.transaction_item ti
      join public.category c on c.id = ti.category_id and c.ledger_id = ti.ledger_id
     where ti.transaction_record_id = v_record_id and ti.ledger_id = v_ledger_id
       and c.system_key = 'discount'
  ) and (
    select coalesce(sum(ti.amount), 0)
      from public.transaction_item ti
      join public.category c on c.id = ti.category_id and c.ledger_id = ti.ledger_id
     where ti.transaction_record_id = v_record_id and ti.ledger_id = v_ledger_id
       and c.type = 'expense'
  ) < 0 then
    raise exception 'discount_exceeds_expense' using errcode = '22023', detail = 'discount_exceeds_expense';
  end if;
  return null;
end;
$$;
revoke all on function public.validate_transaction_record_discount() from public, anon, authenticated, service_role;

create constraint trigger validate_transaction_record_discount
  after insert or update of amount, category_id or delete
  on public.transaction_item
  deferrable initially deferred
  for each row execute function public.validate_transaction_record_discount();

-- 3. 优惠抵扣明细不能作为退款 / 报销的原支出。
create or replace function public.guard_discount_link_target()
returns trigger
language plpgsql
set search_path to 'pg_catalog', 'pg_temp'
as $$
declare
  v_target_id uuid := coalesce(
    to_jsonb(new) ->> 'refunded_item_id',
    to_jsonb(new) ->> 'target_expense_item_id'
  )::uuid;
begin
  if exists (
    select 1 from public.transaction_item ti
     where ti.id = v_target_id and ti.ledger_id = new.ledger_id and ti.amount < 0
  ) then
    raise exception 'refunded_item_invalid' using errcode = '22023', detail = 'refunded_item_invalid';
  end if;
  return new;
end;
$$;

create trigger guard_discount_link_target
  before insert or update on public.transaction_item_refund_link
  for each row execute function public.guard_discount_link_target();
create trigger guard_discount_link_target
  before insert or update on public.transaction_item_reimbursement_link
  for each row execute function public.guard_discount_link_target();

-- 4. 记账 RPC 接受「优惠抵扣」大分类（与 #1470 的税费相同）。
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
          and (c.parent_id is not null or c.system_key in ('consumption_tax', 'discount'))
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

    set constraints public.validate_transaction_record_discount immediate;
    set constraints public.validate_transaction_record_discount deferred;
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
          and (c.parent_id is not null or c.system_key in ('consumption_tax', 'discount'))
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

    set constraints public.validate_transaction_record_discount immediate;
    set constraints public.validate_transaction_record_discount deferred;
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
              and (c.parent_id is not null or c.system_key in ('consumption_tax', 'discount'))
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

    set constraints public.validate_transaction_record_discount immediate;
    set constraints public.validate_transaction_record_discount deferred;
    set constraints public.validate_transaction_record_payments immediate;
    set constraints public.validate_transaction_record_payments deferred;
end;
$$;

-- 5. 明细视图：负数明细（优惠抵扣）的业务净额就是本身金额，且不参与退款 / 报销的剩余与结清。
CREATE OR REPLACE VIEW "public"."transaction_item_with_refund" WITH ("security_invoker"='true') AS
 SELECT "ti"."id",
    "ti"."ledger_id",
    "ti"."transaction_record_id",
    "ti"."account_id",
    "ti"."category_id",
    "ti"."amount",
    "ti"."discount_amount",
    "ti"."balance_delta",
    "ti"."note",
    "ti"."sort_order",
    "ti"."created_by",
    "ti"."created_at",
    "ti"."updated_by",
    "ti"."updated_at",
    "ti"."special_status",
    COALESCE("offsets"."refunded_amount", (0)::numeric) AS "refunded_amount",
    (EXISTS ( SELECT 1
           FROM (("public"."transaction_item_refund_link" "link"
             JOIN "public"."transaction_item" "target_item" ON ((("target_item"."id" = "link"."refunded_item_id") AND ("target_item"."ledger_id" = "link"."ledger_id"))))
             JOIN "public"."transaction_record" "target_record" ON ((("target_record"."id" = "target_item"."transaction_record_id") AND ("target_record"."ledger_id" = "target_item"."ledger_id"))))
          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND ("link"."refund_income_item_id" = "ti"."id") AND ("target_record"."status" = 'active'::"text")))) AS "is_refund_income",
    (EXISTS ( SELECT 1
           FROM (("public"."transaction_item_reimbursement_link" "link"
             JOIN "public"."transaction_item" "target_item" ON ((("target_item"."id" = "link"."target_expense_item_id") AND ("target_item"."ledger_id" = "link"."ledger_id"))))
             JOIN "public"."transaction_record" "target_record" ON ((("target_record"."id" = "target_item"."transaction_record_id") AND ("target_record"."ledger_id" = "target_item"."ledger_id"))))
          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND ("link"."reimbursement_income_item_id" = "ti"."id") AND ("target_record"."status" = 'active'::"text")))) AS "is_reimbursement_income",
    (EXISTS ( SELECT 1
           FROM "public"."transaction_item_refund_link" "link"
          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND (("link"."refunded_item_id" = "ti"."id") OR ("link"."refund_income_item_id" = "ti"."id"))))) AS "has_refund_link",
    (EXISTS ( SELECT 1
           FROM "public"."transaction_item_reimbursement_link" "link"
          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND (("link"."target_expense_item_id" = "ti"."id") OR ("link"."reimbursement_income_item_id" = "ti"."id"))))) AS "has_reimbursement_link",
    CASE
            WHEN ("ti"."amount" < (0)::numeric) THEN "ti"."amount"
            ELSE GREATEST(("ti"."amount" - COALESCE("offsets"."applied_amount", (0)::numeric)), (0)::numeric)
        END AS "business_net_amount",
    COALESCE("offsets"."reimbursed_amount", (0)::numeric) AS "reimbursement_amount"
   FROM ("public"."transaction_item" "ti"
     LEFT JOIN LATERAL ( WITH "targets" AS (
                 SELECT "ti"."id"
                  WHERE ((EXISTS ( SELECT 1
                           FROM "public"."transaction_item_refund_link" "link"
                          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND ("link"."refunded_item_id" = "ti"."id")))) OR (EXISTS ( SELECT 1
                           FROM "public"."transaction_item_reimbursement_link" "link"
                          WHERE (("link"."ledger_id" = "ti"."ledger_id") AND ("link"."target_expense_item_id" = "ti"."id")))))
                UNION
                 SELECT "l"."refunded_item_id"
                   FROM "public"."transaction_item_refund_link" "l"
                  WHERE (("l"."ledger_id" = "ti"."ledger_id") AND ("l"."refund_income_item_id" = "ti"."id"))
                UNION
                 SELECT "l"."target_expense_item_id"
                   FROM "public"."transaction_item_reimbursement_link" "l"
                  WHERE (("l"."ledger_id" = "ti"."ledger_id") AND ("l"."reimbursement_income_item_id" = "ti"."id"))
                ), "allocations" AS (
                 SELECT "a"."target_id",
                    "a"."income_id",
                    "a"."is_refund",
                    "a"."income_amount",
                    "a"."income_currency",
                    "a"."target_currency",
                    "a"."converted_amount",
                    "a"."applied_target",
                    "a"."applied_income",
                    "a"."rate",
                    "a"."rate_date"
                   FROM ("targets" "t"
                     CROSS JOIN LATERAL "public"."transaction_link_allocations"("ti"."ledger_id", "t"."id") "a"("target_id", "income_id", "is_refund", "income_amount", "income_currency", "target_currency", "converted_amount", "applied_target", "applied_income", "rate", "rate_date"))
                )
         SELECT "sum"("allocations"."converted_amount") FILTER (WHERE (("allocations"."target_id" = "ti"."id") AND "allocations"."is_refund")) AS "refunded_amount",
            "sum"("allocations"."converted_amount") FILTER (WHERE (("allocations"."target_id" = "ti"."id") AND (NOT "allocations"."is_refund"))) AS "reimbursed_amount",
            ("sum"(
                CASE
                    WHEN ("allocations"."target_id" = "ti"."id") THEN "allocations"."applied_target"
                    ELSE (0)::numeric
                END) + "sum"(
                CASE
                    WHEN ("allocations"."income_id" = "ti"."id") THEN "allocations"."applied_income"
                    ELSE (0)::numeric
                END)) AS "applied_amount"
           FROM "allocations") "offsets" ON (true));


CREATE OR REPLACE VIEW "public"."transaction_item_with_refund_and_manual_settlement" WITH ("security_invoker"='true') AS
 SELECT "item_view"."id",
    "item_view"."ledger_id",
    "item_view"."transaction_record_id",
    "item_view"."account_id",
    "item_view"."category_id",
    "item_view"."amount",
    "item_view"."discount_amount",
    "item_view"."balance_delta",
    "item_view"."note",
    "item_view"."sort_order",
    "item_view"."created_by",
    "item_view"."created_at",
    "item_view"."updated_by",
    "item_view"."updated_at",
    "item_view"."special_status",
    "item_view"."refunded_amount",
    "item_view"."is_refund_income",
    "item_view"."is_reimbursement_income",
    "item_view"."has_refund_link",
    "item_view"."has_reimbursement_link",
    "item_view"."business_net_amount",
    "item_view"."reimbursement_amount",
    "target_item"."manually_settled",
        CASE
            WHEN (("target_category"."type" = 'expense'::"text") AND ("item_view"."amount" >= (0)::numeric)) THEN (("item_view"."amount" - COALESCE("item_view"."refunded_amount", (0)::numeric)) - COALESCE("item_view"."reimbursement_amount", (0)::numeric))
            ELSE NULL::numeric
        END AS "remaining_offset_amount",
    COALESCE(((("target_category"."type" = 'expense'::"text") AND ("item_view"."amount" >= (0)::numeric)) AND (((("item_view"."amount" - COALESCE("item_view"."refunded_amount", (0)::numeric)) - COALESCE("item_view"."reimbursement_amount", (0)::numeric)) <= (0)::numeric) OR (("target_item"."manually_settled" IS TRUE) AND ((COALESCE("item_view"."refunded_amount", (0)::numeric) + COALESCE("item_view"."reimbursement_amount", (0)::numeric)) > (0)::numeric)))), false) AS "is_settled"
   FROM (("public"."transaction_item_with_refund" "item_view"
     JOIN "public"."transaction_item" "target_item" ON ((("target_item"."id" = "item_view"."id") AND ("target_item"."ledger_id" = "item_view"."ledger_id"))))
     LEFT JOIN "public"."category" "target_category" ON ((("target_category"."id" = "target_item"."category_id") AND ("target_category"."ledger_id" = "target_item"."ledger_id"))));



-- 6. 分组汇总：逐明细统计时优惠抵扣记为负数支出。
create or replace function public.load_transaction_group_summaries_with_special_status(
    p_ledger_id uuid,
    p_group_by text,
    p_date_start timestamptz default null,
    p_date_end timestamptz default null,
    p_record_type text default 'all',
    p_merchant_id uuid default null,
    p_account_id uuid default null,
    p_parent_category_id uuid default null,
    p_category_id uuid default null,
    p_member_id uuid default null,
    p_special_statuses text[] default null,
    p_offset integer default 0,
    p_limit integer default 20,
    p_holder_id text default null,
    p_query text default null
)
returns table (
    group_id text,
    group_key text,
    group_label text,
    income numeric,
    expense numeric,
    balance numeric,
    transaction_count integer,
    latest_transaction_at timestamptz,
    shared_payment_record_count integer,
    shared_payment_record_total_amount numeric,
    group_currency text,
    missing_rate_count integer
)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
with filter_flags as (
    select
        -- 账户以外的明细级筛选：存在时命中部分由明细决定，账户筛选只决定记录是否出现。
        (
            p_parent_category_id is not null
            or p_category_id is not null
            or coalesce(array_length(p_special_statuses, 1), 0) > 0
            or p_record_type = 'refundableExpense'
        ) as has_other_item_filters,
        (p_account_id is not null or p_holder_id is not null) as has_account_scope,
        -- #1251：时间分组与商家 / 成员一样按记录级汇总；有账户集合筛选时也由这里汇总。
        p_group_by in ('year', 'quarter', 'month', 'week', 'day') as is_time_group
),
-- 账户的持有人：持有人 ID 为成员 user_id 或占位 placeholder_id，无持有人的账户归入 'none'。
account_holders as (
    select
        a.id as account_id,
        coalesce(ah.user_id, ah.placeholder_id)::text as holder_id
    from public.account a
    join public.account_holder ah
      on ah.account_id = a.id
     and ah.ledger_id = a.ledger_id
    where a.ledger_id = p_ledger_id

    union all

    select a.id, 'none'
    from public.account a
    where a.ledger_id = p_ledger_id
      and not exists (
          select 1
          from public.account_holder ah
          where ah.account_id = a.id
            and ah.ledger_id = a.ledger_id
      )
),
-- 账户集合筛选：账户筛选与持有人筛选的交集；没有这两个筛选时不使用。
scope_accounts as (
    select distinct ah.account_id
    from account_holders ah
    where (p_account_id is null or ah.account_id = p_account_id)
      and (p_holder_id is null or ah.holder_id = p_holder_id)
),
base_items as (
    select
        tr.id as record_id,
        tr.type as record_type,
        tr.transaction_at,
        tr.merchant_id,
        tr.created_by,
        ti.id as item_id,
        ti.account_id,
        ti.sort_order,
        ti.category_id,
        c.system_key as category_system_key,
        ti.special_status,
        ti.amount,
        ti.business_net_amount,
        ti.refunded_amount,
        ti.reimbursement_amount,
        c.type as category_type,
        c.parent_id,
        case
            when tr.type = 'balance_adjustment' then 0::numeric
            when tr.type = 'transfer' and c.system_key = 'transfer_fee' then -ti.business_net_amount
            when tr.type = 'transfer' then 0::numeric
            when c.type = 'income' then ti.business_net_amount
            when c.type = 'expense' then -ti.business_net_amount
            else 0::numeric
        end as signed_amount
    from public.transaction_record tr
    join public.transaction_item_with_refund ti
      on ti.transaction_record_id = tr.id
     and ti.ledger_id = tr.ledger_id
    left join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type in ('normal', 'transfer', 'balance_adjustment')
      and public.current_user_is_active_ledger_member(p_ledger_id)
      and (p_date_start is null or tr.transaction_at >= p_date_start)
      and (p_date_end is null or tr.transaction_at < p_date_end)
      and (p_merchant_id is null or tr.merchant_id = p_merchant_id)
      and (p_member_id is null or tr.created_by = p_member_id)
      -- #1275：明细搜索的月份分组只汇总命中搜索词的记录。
      and (
          p_query is null
          or tr.id in (
              select matched.record_id
              from public.transaction_search_matched_records(p_ledger_id, p_query) matched
          )
      )
),
record_profiles as (
    -- 记录级收支判定用窗口函数直接算在每条明细上（#1346）：原来先按记录汇总再 join 回明细，
    -- 两个 CTE 都没有统计信息，规划器选了逐行比较的嵌套循环，1700 笔记录就要 2 秒以上。
    select
        bi.*,
        bool_or(bi.category_type = 'expense') over record_window as has_expense,
        bool_or(bi.category_type = 'income') over record_window as has_income,
        sum(bi.signed_amount) over record_window as net_amount
    from base_items bi
    window record_window as (partition by bi.record_id)
),
record_payments as (
    select
        p.transaction_record_id as record_id,
        count(*) as payment_count,
        count(sa.account_id) as scope_payment_count,
        sum(p.amount) as record_total_amount,
        coalesce(sum(p.balance_delta) filter (where sa.account_id is not null), 0) as account_share_delta
    from public.transaction_payment p
    left join scope_accounts sa on sa.account_id = p.account_id
    where p.ledger_id = p_ledger_id
      and p.transaction_record_id in (select bi.record_id from base_items bi)
    group by p.transaction_record_id
),
-- 有账户集合筛选时，付款账户一部分在集合内、一部分在集合外的记录（「共同支付」）。
-- 付款账户全在集合内（例如同一持有人的两个账户）时份额 = 整笔，不算共同支付。
shared_records as (
    select
        rp.record_id,
        rp.record_total_amount
    from record_payments rp
    cross join filter_flags ff
    where ff.has_account_scope
      and rp.scope_payment_count >= 1
      and rp.scope_payment_count < rp.payment_count
),
matched_items as (
    select bi.*
    from record_profiles bi
    cross join filter_flags ff
    where (
        p_record_type = 'all'
        or (p_record_type = 'transfer' and bi.record_type = 'transfer')
        or (
            p_record_type = 'income'
            and (
                bi.net_amount > 0
                or (
                    bi.net_amount = 0
                    and bi.has_income
                    and not bi.has_expense
                )
            )
        )
        or (
            p_record_type = 'expense'
            and (
                bi.net_amount < 0
                or (
                    bi.net_amount = 0
                    and bi.has_expense
                    and not bi.has_income
                )
            )
        )
        or (
            p_record_type = 'refundableExpense'
            and bi.record_type = 'normal'
            and bi.category_type = 'expense'
        )
    )
      and (
          not ff.has_account_scope
          or exists (
              select 1
              from public.transaction_account_movement m
              join scope_accounts sa on sa.account_id = m.account_id
              where m.ledger_id = p_ledger_id
                and m.transaction_record_id = bi.record_id
          )
      )
      and (
          p_parent_category_id is null
          or bi.parent_id = p_parent_category_id
          or bi.category_id = p_parent_category_id
      )
      and (p_category_id is null or bi.category_id = p_category_id)
      and (bi.record_type <> 'transfer' or bi.category_system_key is distinct from 'transfer_fee'
           or not ff.has_account_scope or bi.account_id in (select account_id from scope_accounts))
      -- 支出筛选按发生手续费的转出账户归属，不将转入账户计为支出。
      and (p_record_type <> 'expense' or bi.record_type <> 'transfer'
           or not ff.has_account_scope
           or (bi.category_system_key = 'transfer_fee'
               and bi.account_id in (select account_id from scope_accounts)))
      and (
          coalesce(array_length(p_special_statuses, 1), 0) = 0
          or bi.special_status::text = any(p_special_statuses)
      )
),
matched_records as (
    select distinct
        mi.record_id,
        mi.record_type,
        mi.transaction_at,
        mi.merchant_id,
        mi.created_by
    from matched_items mi
),
share_records as (
    -- 记录级维度下只计账户集合份额（实际收付）的记录：共同支付记录；
    -- 持有人筛选时（#909 口径 1）为所有普通记录，退款 / 报销收入也按实际进入的账户计入。
    select rp.record_id, rp.account_share_delta
    from record_payments rp
    cross join filter_flags ff
    where (p_group_by in ('merchant', 'member') or ff.is_time_group)
      and not ff.has_other_item_filters
      and (
          rp.record_id in (select sr.record_id from shared_records sr)
          or (p_holder_id is not null and rp.scope_payment_count >= 1)
      )
),
group_rows as (
    -- 按账户 / 按持有人分组：命中记录在账户集合内的实际收付，按账户或账户的持有人归组。
    select
        k.key,
        mr.record_id,
        null::uuid as item_id,
        mr.transaction_at,
        case
            when mr.record_type = 'normal' then m.balance_delta
            else 0::numeric
        end as signed_amount
    from matched_records mr
    join public.transaction_account_movement m
      on m.ledger_id = p_ledger_id
     and m.transaction_record_id = mr.record_id
    cross join filter_flags ff
    cross join lateral (
        select m.account_id::text as key
        where p_group_by = 'account'

        union all

        select ah.holder_id
        from account_holders ah
        where p_group_by = 'holder'
          and ah.account_id = m.account_id
    ) k
    where p_group_by in ('account', 'holder')
      and (
          not ff.has_account_scope
          or m.account_id in (select sa.account_id from scope_accounts sa)
      )

    union all

    -- 按已匹配的手续费分类明细归属转出账户，避免用 sort_order 判断业务含义。
    select
        k.key,
        mi.record_id,
        null::uuid,
        mi.transaction_at,
        mi.signed_amount
    from matched_items mi
    cross join filter_flags ff
    cross join lateral (
        select mi.account_id::text as key
        where p_group_by = 'account'

        union all

        select ah.holder_id
        from account_holders ah
        where p_group_by = 'holder'
          and ah.account_id = mi.account_id
    ) k
    where p_group_by in ('account', 'holder')
      and mi.record_type = 'transfer'
      and mi.category_system_key = 'transfer_fee'
      and (
          not ff.has_account_scope
          or mi.account_id in (select sa.account_id from scope_accounts sa)
      )

    union all

    -- 记录级维度下的份额行：每笔记录一行。
    select
        case p_group_by
            when 'merchant' then coalesce(mr.merchant_id::text, 'unknown')
            when 'member' then coalesce(mr.created_by::text, 'unknown')
            else public.transaction_time_group_key(p_group_by, mr.transaction_at)
        end,
        mr.record_id,
        null::uuid,
        mr.transaction_at,
        sr.account_share_delta
    from matched_records mr
    join share_records sr on sr.record_id = mr.record_id

    union all

    -- #917：记录级维度先抵消同一笔内的收入与支出，再分收入 / 支出桶。
    select
        case p_group_by
            when 'merchant' then coalesce(mi.merchant_id::text, 'unknown')
            when 'member' then coalesce(mi.created_by::text, 'unknown')
            else public.transaction_time_group_key(p_group_by, mi.transaction_at)
        end,
        mi.record_id,
        null::uuid,
        max(mi.transaction_at),
        sum(mi.signed_amount)
    from matched_items mi
    cross join filter_flags ff
    -- 有账户集合筛选时，商家 / 成员沿用下面的逐明细统计；时间分组仍按记录净额（与 TS 汇总一致）。
    where (ff.is_time_group or (p_group_by in ('merchant', 'member') and not ff.has_account_scope))
      and not exists (
          select 1 from share_records sr where sr.record_id = mi.record_id
      )
    group by mi.record_id, mi.merchant_id, mi.created_by, mi.transaction_at

    union all

    -- 明细级维度仍逐行统计，不分摊同笔抵扣。

    select
        case p_group_by
            when 'merchant' then coalesce(mi.merchant_id::text, 'unknown')
            when 'parentCategory' then coalesce(mi.parent_id, mi.category_id)::text
            when 'category' then coalesce(mi.category_id::text, 'unknown')
            when 'member' then coalesce(mi.created_by::text, 'unknown')
            when 'specialStatus' then mi.special_status::text
            else 'unknown'
        end,
        mi.record_id,
        mi.item_id,
        mi.transaction_at,
        mi.signed_amount
    from matched_items mi
    cross join filter_flags ff
    where p_group_by not in ('account', 'holder')
      and not ff.is_time_group
      and (p_group_by not in ('merchant', 'member') or ff.has_account_scope)
      and (p_group_by <> 'specialStatus' or mi.special_status is not null)
      -- 分类分组只纳入普通记录：转账、余额调整没有分类，不进入「未知」组。
      and (p_group_by not in ('parentCategory', 'category') or mi.record_type = 'normal'
           or (mi.record_type = 'transfer' and mi.category_system_key = 'transfer_fee'))
      and not exists (
          select 1
          from share_records sr
          where sr.record_id = mi.record_id
      )
),
discount_items as (
    -- #835：逐明细统计时，「优惠抵扣」明细记为负数支出，不当成收入。
    select mi.item_id
    from matched_items mi
    where mi.category_system_key = 'discount'
),
group_rows_per_record as (
    -- 只在每笔、每组内分别累计收入与支出：逐明细及持有人混合收支不可净额化。
    select gr.key, gr.record_id, max(gr.transaction_at) as latest_at,
           count(distinct gr.item_id) as item_count,
           sum(case when di.item_id is not null then 0
                    when gr.signed_amount > 0 then gr.signed_amount else 0 end) as raw_income,
           sum(case when di.item_id is not null then -gr.signed_amount
                    when gr.signed_amount < 0 then -gr.signed_amount else 0 end) as raw_expense
    from group_rows gr
    left join discount_items di on di.item_id = gr.item_id
    group by gr.key, gr.record_id
),
group_rows_converted as (
    select gr.*,
        case when p_group_by = 'account' then gr.raw_income
             else public.convert_ledger_amount(gr.raw_income, rr.ledger_rate) end as converted_income,
        case when p_group_by = 'account' then gr.raw_expense
             else public.convert_ledger_amount(gr.raw_expense, rr.ledger_rate) end as converted_expense,
        case when p_group_by <> 'account' and rr.ledger_rate is null
               and (gr.raw_income <> 0 or gr.raw_expense <> 0)
             then 1 else 0 end as missing_rate
    from group_rows_per_record gr
    left join public.transaction_record_ledger_rate rr
      on rr.ledger_id = p_ledger_id and rr.record_id = gr.record_id
),
grouped as (
    select gr.key,
        (case when p_group_by = 'specialStatus'
              then sum(gr.item_count) else count(*) end)::bigint as count_value,
        sum(gr.converted_income) as income_value,
        sum(gr.converted_expense) as expense_value,
        sum(gr.converted_income - gr.converted_expense) as balance_value,
        sum(gr.missing_rate)::integer as missing_rate_count,
        max(gr.latest_at) as latest_at
    from group_rows_converted gr
    group by gr.key
),
shared_grouped as (
    -- 一笔记录在一个组内只计一次。
    select
        gr.key,
        count(*) as record_count,
        sum(case when p_group_by = 'account' then sr.record_total_amount
                 else public.convert_ledger_amount(sr.record_total_amount, rr.ledger_rate)
            end) as record_total_amount
    from (
        select distinct key, record_id
        from group_rows
    ) gr
    join shared_records sr on sr.record_id = gr.record_id
    left join public.transaction_record_ledger_rate rr on rr.ledger_id = p_ledger_id and rr.record_id = gr.record_id
    group by gr.key
),
labeled as (
    select
        g.*,
        case p_group_by
            when 'merchant' then coalesce((
                select m.name
                from public.merchant m
                where m.id::text = g.key
                  and m.ledger_id = p_ledger_id
            ), '未知商家')
            when 'account' then coalesce((
                select a.name
                from public.account a
                where a.id::text = g.key
                  and a.ledger_id = p_ledger_id
            ), '未知账户')
            when 'parentCategory' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), '未知大分类')
            when 'category' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), '未知小分类')
            when 'member' then coalesce(member_label.name, '未知成员')
            -- 占位成员与正式成员一样显示名称。
            when 'holder' then case
                when g.key = 'none' then '未指定持有人'
                else coalesce(
                    member_label.name,
                    (
                        select p.display_name
                        from public.ledger_placeholder_member p
                        where p.id::text = g.key
                          and p.ledger_id = p_ledger_id
                    ),
                    '未知持有人'
                )
            end
            when 'specialStatus' then case g.key
                when 'pending_reimbursement' then '待报销'
                when 'reimbursed' then '已报销'
                when 'reimbursement_surplus' then '核销结余'
                else '未知状态'
            end
            else '未知分组'
        end as label
    from grouped g
    left join lateral (
        select coalesce(nullif(trim(setting.display_name), ''), u.display_name) as name
        from public.app_user u
        left join public.ledger_member_display_setting setting
          on setting.user_id = u.id
         and setting.ledger_id = p_ledger_id
        where p_group_by in ('member', 'holder')
          and u.id::text = g.key
    ) member_label on true
)
select
    p_group_by || ':' || labeled.key,
    labeled.key,
    labeled.label,
    coalesce(labeled.income_value, 0),
    coalesce(labeled.expense_value, 0),
    coalesce(labeled.balance_value, 0),
    labeled.count_value::integer,
    labeled.latest_at,
    coalesce(sg.record_count, 0)::integer,
    coalesce(sg.record_total_amount, 0),
    case when p_group_by = 'account'
         then (select a.currency from public.account a where a.id::text = labeled.key and a.ledger_id = p_ledger_id)
         else (select l.base_currency from public.ledger l where l.id = p_ledger_id)
    end,
    coalesce(labeled.missing_rate_count, 0)
from labeled
left join shared_grouped sg on sg.key = labeled.key
order by
    case when p_group_by = 'specialStatus' then
        case labeled.key
            when 'pending_reimbursement' then 1
            when 'reimbursed' then 2
            when 'reimbursement_surplus' then 3
            else 4
        end
    end,
    labeled.latest_at desc,
    labeled.label
offset greatest(p_offset, 0)
limit greatest(p_limit, 1);
$$;
revoke all on function public.load_transaction_group_summaries_with_special_status(
    uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid, uuid, uuid, text[], integer, integer, text, text
) from public, anon, authenticated, service_role;
grant execute on function public.load_transaction_group_summaries_with_special_status(
    uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid, uuid, uuid, text[], integer, integer, text, text
) to authenticated;

commit;
