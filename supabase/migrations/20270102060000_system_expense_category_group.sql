-- #835 追加：支出的系统分类改成一个大分类「系统分类」，下面是小分类「税费」「优惠抵扣」「手续费」
-- （与收入的「特殊收入」下面放「退款」「报销」相同）。已有账本把原来的三个系统大分类移到「系统分类」下，
-- 分类 id 不变，已有明细不用改。
begin;

alter table public.category drop constraint category_system_key_check;
alter table public.category add constraint category_system_key_check
  check (system_key in ('special_income','refund','reimbursement','system_expense','transfer_fee','consumption_tax','discount'));

-- 1. 系统分类的形状：「系统分类」是支出大分类，下面只能放税费、优惠抵扣、手续费；名称「系统分类」保留。
CREATE OR REPLACE FUNCTION "public"."guard_system_category"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  v_parent_key text;
  v_normalized_name text;
  v_allow_system_write boolean :=
    current_user = 'postgres'
    and coalesce(current_setting('app.allow_system_category_write', true), '') = 'true';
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
    -- 系统分类只读，排序也固定在最后（#835 追加），只有受控的系统写入可以改。
    if not v_allow_system_write
       and (to_jsonb(new) - array['updated_at', 'updated_by'])
       is distinct from
       (to_jsonb(old) - array['updated_at', 'updated_by']) then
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
    if v_parent_key in ('transfer_fee', 'consumption_tax', 'discount', 'refund', 'reimbursement') then
      raise exception 'category_system_parent_locked' using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
    if v_parent_key = 'system_expense'
       and coalesce(new.system_key, '') not in ('transfer_fee', 'consumption_tax', 'discount') then
      raise exception 'category_system_parent_locked'
        using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
    if v_parent_key = 'special_income'
       and coalesce(new.system_key, '') not in ('refund', 'reimbursement') then
      raise exception 'category_system_parent_locked'
        using errcode = '22023', detail = 'category_system_parent_locked';
    end if;
  end if;

  if new.system_key is not null then
    if (new.system_key = 'system_expense'
        and (new.type <> 'expense' or new.parent_id is not null))
       or (new.system_key in ('transfer_fee', 'consumption_tax', 'discount')
        and (new.type <> 'expense' or v_parent_key is distinct from 'system_expense'))
       or (new.system_key in ('special_income', 'refund', 'reimbursement') and new.type <> 'income')
       or (new.system_key = 'special_income' and new.parent_id is not null)
       or (new.system_key in ('refund', 'reimbursement')
           and (new.parent_id is null or v_parent_key is distinct from 'special_income')) then
      raise exception 'category_system_invalid'
        using errcode = '22023', detail = 'category_system_invalid';
    end if;
  else
    v_normalized_name := btrim(new.name);
    if v_normalized_name in ('特殊收入', '退款', '报销', '系统分类', '手续费', '税费', '优惠抵扣')
       and (tg_op = 'INSERT' or v_normalized_name is distinct from btrim(old.name)) then
      raise exception 'category_name_reserved'
        using errcode = '22023', detail = 'category_name_reserved';
    end if;
  end if;

  return new;
end;
$$;

-- 2. 新账本：建「系统分类」和它下面的三个小分类。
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
    'special_income', 99999, p_user_id, p_user_id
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

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values (
    p_ledger_id, null, 'expense', '系统分类', 'bill', '#FDE68A',
    'system_expense', 99999, p_user_id, p_user_id
  )
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  select id into strict v_root_id
    from public.category
   where ledger_id = p_ledger_id and system_key = 'system_expense';

  insert into public.category (
    ledger_id, parent_id, type, name, icon_name, color,
    system_key, sort_order, created_by, updated_by
  )
  values
    (p_ledger_id, v_root_id, 'expense', '税费', 'tax', '#FDE68A',
     'consumption_tax', 10, p_user_id, p_user_id),
    (p_ledger_id, v_root_id, 'expense', '优惠抵扣', 'coupon', '#FDE68A',
     'discount', 20, p_user_id, p_user_id),
    (p_ledger_id, v_root_id, 'expense', '手续费', 'transfer-fee', '#FDE68A',
     'transfer_fee', 30, p_user_id, p_user_id)
  on conflict (ledger_id, system_key) where system_key is not null do nothing;

  perform set_config('app.allow_system_category_write', 'false', true);
end;
$$;

-- 3. 转账手续费分类没有时，用同一个初始化函数建。
CREATE OR REPLACE FUNCTION "public"."get_or_create_transfer_fee_category"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare v_id uuid;
begin
  select c.id into v_id from public.category c where c.ledger_id=p_ledger_id and c.system_key='transfer_fee';
  if v_id is null then
    -- 「手续费」在大分类「系统分类」下，与新账本初始化同一函数建。
    perform public.initialize_ledger_system_categories(p_ledger_id, p_user_id);
    select c.id into strict v_id from public.category c where c.ledger_id=p_ledger_id and c.system_key='transfer_fee';
  end if;
  return v_id;
end;
$$;

-- 4. 转账明细只能用「手续费」，它现在是小分类。
CREATE OR REPLACE FUNCTION "public"."validate_transaction_item_category_shape"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_record_type text;
begin
    select tr.type
    into v_record_type
    from public.transaction_record tr
    where tr.id = new.transaction_record_id
      and tr.ledger_id = new.ledger_id;

    if v_record_type is null then
        raise exception 'transaction_record_invalid' using errcode = '23503';
    end if;

    if (v_record_type = 'balance_adjustment' and new.category_id is not null)
      or (v_record_type = 'transfer' and new.category_id is not null and not exists (
        select 1 from public.category c where c.id=new.category_id and c.ledger_id=new.ledger_id
          and c.system_key='transfer_fee' and c.type='expense'
      )) then
        raise exception 'transaction_item_category_invalid' using errcode = '23514';
    end if;

    if v_record_type = 'normal' and new.category_id is null then
        raise exception 'transaction_item_category_required' using errcode = '23514';
    end if;

    -- 普通记录的余额来自付款明细，明细不再保存 balance_delta。
    if (v_record_type = 'normal') = (new.balance_delta is not null) then
        raise exception 'transaction_item_balance_delta_invalid' using errcode = '23514';
    end if;

    -- 普通记录的账户来自付款明细，明细不再保存 account_id；转账 / 余额调整的账户仍在明细上。
    if (v_record_type = 'normal') = (new.account_id is not null) then
        raise exception 'transaction_item_account_invalid' using errcode = '23514';
    end if;

    return new;
end;
$$;

-- 5. 已有账本：建「系统分类」，把原来的三个系统大分类移到它下面。
--    账本里已有同名的自建大分类时先改名，避免撞名称唯一约束。
do $$
declare
  v_ledger record;
  v_root_id uuid;
begin
  update public.category c
     set name = '系统分类（自建）'
   where c.parent_id is null
     and c.type = 'expense'
     and c.system_key is null
     and c.is_archived = false
     and btrim(c.name) = '系统分类';

  perform set_config('app.allow_system_category_write', 'true', true);

  for v_ledger in
    select distinct c.ledger_id, l.owner_user_id
      from public.category c
      join public.ledger l on l.id = c.ledger_id
     where c.system_key in ('transfer_fee', 'consumption_tax', 'discount')
  loop
    insert into public.category (
      ledger_id, parent_id, type, name, icon_name, color,
      system_key, sort_order, created_by, updated_by
    )
    values (
      v_ledger.ledger_id, null, 'expense', '系统分类', 'bill', '#FDE68A',
      'system_expense', 99999, v_ledger.owner_user_id, v_ledger.owner_user_id
    )
    on conflict (ledger_id, system_key) where system_key is not null do nothing;

    select id into strict v_root_id
      from public.category
     where ledger_id = v_ledger.ledger_id and system_key = 'system_expense';

    update public.category c
       set parent_id = v_root_id,
           sort_order = case c.system_key
             when 'consumption_tax' then 10
             when 'discount' then 20
             else 30
           end
     where c.ledger_id = v_ledger.ledger_id
       and c.system_key in ('transfer_fee', 'consumption_tax', 'discount');
  end loop;

  perform set_config('app.allow_system_category_write', 'false', true);
end;
$$;

commit;
