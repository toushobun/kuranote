-- #835 追加：系统分类（特殊收入、退款、报销、手续费、税费、优惠抵扣）只读，排序固定在最后、不能手动排序。
-- 以前系统分类可以拖动排序，新建的大分类排序号也会排到系统分类后面；这里把已有数据整理好，
-- 之后排序只处理用户自己的分类。
begin;

-- 1. 整理已有数据：用户自己的大分类按现在的顺序重新编号（10、20…），系统分类固定在最后。
do $$
begin
  perform set_config('app.allow_system_category_write', 'true', true);

  with ordered as (
    select c.id,
           (row_number() over (
              partition by c.ledger_id, c.type
              order by c.sort_order, c.name, c.id
           ) * 10)::integer as next_sort_order
      from public.category c
     where c.parent_id is null
       and c.system_key is null
       and c.is_archived = false
  )
  update public.category c
     set sort_order = ordered.next_sort_order
    from ordered
   where c.id = ordered.id
     and c.sort_order <> ordered.next_sort_order;

  update public.category c
     set sort_order = case c.system_key
           when 'discount' then 99997
           when 'consumption_tax' then 99998
           when 'transfer_fee' then 99999
           when 'special_income' then 99999
           when 'refund' then 10
           when 'reimbursement' then 20
         end
   where c.system_key is not null
     and c.sort_order is distinct from case c.system_key
           when 'discount' then 99997
           when 'consumption_tax' then 99998
           when 'transfer_fee' then 99999
           when 'special_income' then 99999
           when 'refund' then 10
           when 'reimbursement' then 20
         end;

  perform set_config('app.allow_system_category_write', 'false', true);
end;
$$;

-- 2. 系统分类的排序也不能改（以前只锁名称、图标等）。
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

-- 3. 新账本的「特殊收入」也排在最后。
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

-- 4. 排序只处理用户自己的分类：提交的 id 必须正好是同级的非系统分类。
create or replace function public.reorder_categories(
    p_ledger_id uuid,
    p_type text,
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
    v_category_count integer;
    v_distinct_count integer;
    v_sibling_ids uuid[];
    v_submitted_ids uuid[];
    v_updated_count integer;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null then
        raise exception 'ledger_required'
            using errcode = '22023', detail = 'ledger_required';
    end if;

    if p_type is null or p_type not in ('expense', 'income') then
        raise exception 'category_type_invalid'
            using errcode = '22023', detail = 'category_type_invalid';
    end if;

    v_category_count := coalesce(cardinality(p_category_ids), 0);
    if v_category_count < 1 or v_category_count > 200 then
        raise exception 'category_order_invalid'
            using errcode = '22023', detail = 'category_order_invalid';
    end if;

    if exists (
        select 1
        from unnest(p_category_ids) as submitted(category_id)
        where submitted.category_id is null
    ) then
        raise exception 'category_order_invalid'
            using errcode = '22023', detail = 'category_order_invalid';
    end if;

    select count(*)
      into v_distinct_count
      from (
          select distinct submitted.category_id
          from unnest(p_category_ids) as submitted(category_id)
      ) distinct_categories;

    if v_distinct_count <> v_category_count then
        raise exception 'category_order_invalid'
            using errcode = '22023', detail = 'category_order_invalid';
    end if;

    if not exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = v_user_id
          and lm.status = 'active'
          and lm.role in ('owner', 'admin')
          and au.status = 'active'
    ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    -- PostgreSQL 不提供可锁定“不存在行”的谓词锁。为了同时防住并发新增、
    -- 归档和排序，使用最小可证明正确的表级写锁，而不是只锁当前 sibling 行。
    lock table public.category in share row exclusive mode;

    if not exists (
        select 1
        from public.ledger l
        where l.id = p_ledger_id
          and l.is_archived = false
    ) then
        raise exception 'ledger_not_found'
            using errcode = 'P0002', detail = 'ledger_not_found';
    end if;

    -- 取得并发锁后再次验证成员和权限，避免等待锁期间权限已发生变化。
    if not exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = v_user_id
          and lm.status = 'active'
          and lm.role in ('owner', 'admin')
          and au.status = 'active'
    ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if p_parent_id is not null and not exists (
        select 1
        from public.category parent
        where parent.id = p_parent_id
          and parent.ledger_id = p_ledger_id
          and parent.type = p_type
          and parent.parent_id is null
          and parent.is_archived = false
    ) then
        raise exception 'category_parent_invalid'
            using errcode = '22023', detail = 'category_parent_invalid';
    end if;

    select coalesce(array_agg(locked_category.id order by locked_category.id), '{}'::uuid[])
      into v_sibling_ids
      from (
          select c.id
          from public.category c
          where c.ledger_id = p_ledger_id
            and c.type = p_type
            and c.parent_id is not distinct from p_parent_id
            and c.is_archived = false
            and c.system_key is null
          order by c.id
          for update
      ) locked_category;

    select coalesce(array_agg(submitted.category_id order by submitted.category_id), '{}'::uuid[])
      into v_submitted_ids
      from unnest(p_category_ids) as submitted(category_id);

    if v_submitted_ids is distinct from v_sibling_ids then
        raise exception 'category_set_invalid'
            using errcode = '22023', detail = 'category_set_invalid';
    end if;

    with submitted_order as (
        select ordered.category_id, ordered.position
        from unnest(p_category_ids) with ordinality as ordered(category_id, position)
    )
    update public.category c
       set sort_order = (submitted_order.position * 10)::integer,
           updated_by = v_user_id
      from submitted_order
     where c.id = submitted_order.category_id
       and c.ledger_id = p_ledger_id
       and c.type = p_type
       and c.parent_id is not distinct from p_parent_id
       and c.is_archived = false
       and c.system_key is null;

    get diagnostics v_updated_count = row_count;

    if v_updated_count <> v_category_count then
        raise exception 'category_write_failed'
            using errcode = 'P0001', detail = 'category_write_failed';
    end if;

    return v_updated_count;
end;
$$;

commit;
