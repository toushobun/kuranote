-- 此文件由 supabase/migrations 自动生成，禁止手工修改。
-- 更新命令：npm run db:schema:snapshot:update




SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."transaction_item_special_status" AS ENUM (
    'pending_reimbursement',
    'reimbursed',
    'reimbursement_surplus'
);


ALTER TYPE "public"."transaction_item_special_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."abandon_ledger_setup"("p_ledger_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_ledger public.ledger;
begin
    v_ledger := public.lock_current_user_setup_ledger(p_ledger_id);
    if exists (select 1 from public.ledger_member where ledger_id = p_ledger_id and user_id <> v_ledger.owner_user_id)
       or exists (select 1 from public.ledger_placeholder_member where ledger_id = p_ledger_id)
       or exists (select 1 from public.ledger_invite where ledger_id = p_ledger_id) then
        raise exception 'ledger_setup_has_members' using errcode = '55000', detail = 'ledger_setup_has_members';
    end if;
    if exists (select 1 from public.transaction_record where ledger_id = p_ledger_id)
       or exists (select 1 from public.transaction_item where ledger_id = p_ledger_id)
       or exists (select 1 from public.transaction_item_refund_link where ledger_id = p_ledger_id)
       or exists (select 1 from public.transaction_item_reimbursement_link where ledger_id = p_ledger_id) then
        raise exception 'ledger_setup_has_transactions' using errcode = '55000', detail = 'ledger_setup_has_transactions';
    end if;
    perform set_config('app.ledger_setup_abandonment_ledger_id', p_ledger_id::text, true);
    -- 草稿随 ledger 本体删除；只清理创建阶段实际写入的成员设置与 owner 成员。
    delete from public.ledger_member_display_setting where ledger_id = p_ledger_id;
    delete from public.ledger_member where ledger_id = p_ledger_id;
    delete from public.ledger where id = p_ledger_id;
    perform set_config('app.ledger_setup_abandonment_ledger_id', '', true);
end;
$$;


ALTER FUNCTION "public"."abandon_ledger_setup"("p_ledger_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."ledger_member" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "status" "text" DEFAULT 'invited'::"text" NOT NULL,
    "invited_by" "uuid",
    "invited_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "joined_at" timestamp with time zone,
    "removed_by" "uuid",
    "removed_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ledger_member_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'admin'::"text", 'member'::"text", 'viewer'::"text"]))),
    CONSTRAINT "ledger_member_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'invited'::"text", 'removed'::"text"]))),
    CONSTRAINT "ledger_member_status_time_check" CHECK (((("status" = 'invited'::"text") AND ("joined_at" IS NULL) AND ("removed_at" IS NULL) AND ("removed_by" IS NULL)) OR (("status" = 'active'::"text") AND ("joined_at" IS NOT NULL) AND ("removed_at" IS NULL) AND ("removed_by" IS NULL)) OR (("status" = 'removed'::"text") AND ("removed_at" IS NOT NULL))))
);


ALTER TABLE "public"."ledger_member" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_ledger_invitation"("p_ledger_member_id" "uuid") RETURNS "public"."ledger_member"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid;
    v_member public.ledger_member;
begin
    v_user_id = auth.uid();

    if v_user_id is null then
        raise exception '必须登录后才能接受邀请';
    end if;

    if not exists (
        select 1
        from public.app_user au
        where au.id = v_user_id
          and au.status = 'active'
    ) then
        raise exception '当前用户不存在或已停用';
    end if;

    update public.ledger_member
    set
        status = 'active',
        joined_at = now(),
        updated_by = v_user_id
    where id = p_ledger_member_id
      and user_id = v_user_id
      and status = 'invited'
    returning * into v_member;

    if not found then
        raise exception '邀请不存在、已处理，或不属于当前用户';
    end if;

    return v_member;
end;
$$;


ALTER FUNCTION "public"."accept_ledger_invitation"("p_ledger_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_ledger_invite"("p_token" "text") RETURNS TABLE("ledger_id" "uuid", "ledger_name" "text", "result" "text", "placeholder_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
#variable_conflict use_column
declare
    v_user_id uuid := auth.uid();
    v_token_hash text;
    v_ledger_id uuid;
    v_placeholder_id uuid;
    v_invite public.ledger_invite;
    v_ledger public.ledger;
    v_placeholder public.ledger_placeholder_member;
    v_existing_status text;
    v_result text;
    v_constraint text;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_token is null or btrim(p_token) = '' or length(btrim(p_token)) > 256 then
        raise exception 'invite_invalid'
            using errcode = '22023', detail = 'invite_invalid';
    end if;

    v_token_hash := encode(extensions.digest(btrim(p_token), 'sha256'), 'hex');

    -- 第 1 步：无锁定位，只取账本与占位 ID，不作为状态判断依据。
    select li.ledger_id, li.placeholder_id
      into v_ledger_id, v_placeholder_id
      from public.ledger_invite li
     where li.token_hash = v_token_hash;

    if v_ledger_id is null then
        raise exception 'invite_invalid'
            using errcode = 'P0002', detail = 'invite_invalid';
    end if;

    -- 第 2 步：按账本 → 占位 → 邀请 → 成员 → 账户顺序加锁后复核。
    -- 匿名邀请同样取得账本锁，与同一用户的并发认领串行化。
    select *
      into v_ledger
      from public.ledger l
     where l.id = v_ledger_id
     for update;

    if v_placeholder_id is not null then
        select *
          into v_placeholder
          from public.ledger_placeholder_member p
         where p.id = v_placeholder_id
           and p.ledger_id = v_ledger_id
         for update;
    end if;

    select *
      into v_invite
      from public.ledger_invite li
     where li.token_hash = v_token_hash
     for update;

    if v_invite.id is null
       or v_invite.revoked_at is not null
       or v_invite.ledger_id is distinct from v_ledger_id
       or v_invite.placeholder_id is distinct from v_placeholder_id then
        raise exception 'invite_invalid'
            using errcode = 'P0002', detail = 'invite_invalid';
    end if;

    if v_ledger.id is null or v_ledger.is_archived then
        raise exception 'invite_invalid'
            using errcode = 'P0002', detail = 'invite_invalid';
    end if;

    select lm.status
      into v_existing_status
      from public.ledger_member lm
     where lm.ledger_id = v_ledger_id
       and lm.user_id = v_user_id
       and lm.status <> 'removed'
     for update;

    if v_placeholder_id is null then
        -- 匿名邀请：与原实现一致。
        if v_existing_status = 'active' then
            v_result := 'already_member';
        else
            if v_invite.accepted_at is not null then
                raise exception 'invite_already_used'
                    using errcode = '23505', detail = 'invite_already_used';
            end if;

            perform set_config('app.allow_ledger_invite_accept', 'true', true);

            insert into public.ledger_member (
                ledger_id,
                user_id,
                role,
                status,
                joined_at,
                invited_by,
                created_by,
                updated_by
            ) values (
                v_ledger_id,
                v_user_id,
                v_invite.role,
                'active',
                now(),
                v_invite.inviter_user_id,
                v_invite.inviter_user_id,
                v_user_id
            )
            on conflict (ledger_id, user_id) where status <> 'removed' do update set
                role = excluded.role,
                status = 'active',
                joined_at = now(),
                removed_at = null,
                removed_by = null,
                updated_by = v_user_id;

            perform set_config('app.allow_ledger_invite_accept', 'false', true);

            update public.ledger_invite
               set accepted_at = now(),
                   accepted_by = v_user_id,
                   invite_token = null
             where id = v_invite.id;

            v_result := 'joined';
        end if;
    else
        -- 占位持有的账户及持有行在成员锁之后按账户 ID 顺序锁定。
        perform 1
        from public.account a
        where a.id in (
            select h.account_id
            from public.account_holder h
            where h.placeholder_id = v_placeholder_id
        )
        order by a.id
        for update;

        perform 1
        from public.account_holder h
        where h.placeholder_id = v_placeholder_id
        order by h.account_id
        for update;

        -- 第 3 步：同一接受者的幂等重试。被移除后不能借重放重新入会。
        if v_invite.accepted_at is not null then
            if v_invite.accepted_by = v_user_id
               and v_placeholder.claimed_by = v_user_id
               and v_existing_status = 'active'
               and not exists (
                   select 1
                   from public.account_holder h
                   where h.placeholder_id = v_placeholder_id
               ) then
                v_result := 'claimed';
            else
                raise exception 'invite_already_used'
                    using errcode = '23505', detail = 'invite_already_used';
            end if;
        else
            -- 第 4 步：已有非 removed 成员行一律拒绝，不激活、覆盖或合并。
            if v_existing_status is not null then
                raise exception 'placeholder_claim_existing_member'
                    using errcode = '23505', detail = 'placeholder_claim_existing_member';
            end if;

            if v_placeholder.id is null then
                raise exception 'invite_invalid'
                    using errcode = 'P0002', detail = 'invite_invalid';
            end if;

            if v_placeholder.claimed_by is not null then
                raise exception 'placeholder_already_claimed'
                    using errcode = '23514', detail = 'placeholder_already_claimed';
            end if;

            -- 持有行迁移要求接受者为 active 用户，提前给出稳定错误码。
            if not exists (
                select 1
                from public.app_user au
                where au.id = v_user_id
                  and au.status = 'active'
            ) then
                raise exception 'user_inactive'
                    using errcode = '42501', detail = 'user_inactive';
            end if;

            -- 第 5 步：经既有邀请接受通道插入成员；不使用 UPSERT 掩盖并发。
            perform set_config('app.allow_ledger_invite_accept', 'true', true);

            begin
                insert into public.ledger_member (
                    ledger_id,
                    user_id,
                    role,
                    status,
                    joined_at,
                    invited_by,
                    created_by,
                    updated_by
                ) values (
                    v_ledger_id,
                    v_user_id,
                    v_invite.role,
                    'active',
                    now(),
                    v_invite.inviter_user_id,
                    v_invite.inviter_user_id,
                    v_user_id
                );
            exception when unique_violation then
                get stacked diagnostics v_constraint = constraint_name;
                if v_constraint = 'ledger_member_not_removed_user_unique' then
                    raise exception 'placeholder_claim_existing_member'
                        using errcode = '23505', detail = 'placeholder_claim_existing_member';
                end if;
                raise;
            end;

            perform set_config('app.allow_ledger_invite_accept', 'false', true);

            -- 先写入已接受事实，供管理权限触发器的认领窄分支核验。
            update public.ledger_invite
               set accepted_at = now(),
                   accepted_by = v_user_id,
                   invite_token = null
             where id = v_invite.id;

            -- 第 6 步：迁移该占位的全部持有行（含归档账户），只改身份与更新审计列。
            update public.account_holder h
               set user_id = v_user_id,
                   placeholder_id = null,
                   updated_by = v_user_id
             where h.placeholder_id = v_placeholder_id
               and h.ledger_id = v_ledger_id;

            -- 名称投影为延迟唯一约束，这里立即检查并精确转换，避免提交时的裸 23505。
            begin
                set constraints public.account_active_name_unique immediate;
            exception when unique_violation then
                get stacked diagnostics v_constraint = constraint_name;
                if v_constraint = 'account_active_name_unique' then
                    raise exception 'placeholder_claim_account_name_conflict'
                        using errcode = '23505', detail = 'placeholder_claim_account_name_conflict';
                end if;
                raise;
            end;
            set constraints public.account_active_name_unique deferred;

            -- 第 7 步：确认没有剩余持有引用后再标记认领。
            if exists (
                select 1
                from public.account_holder h
                where h.placeholder_id = v_placeholder_id
            ) then
                raise exception 'account_holder_changed'
                    using errcode = '40001', detail = 'account_holder_changed';
            end if;

            update public.ledger_placeholder_member
               set claimed_by = v_user_id,
                   claimed_at = now()
             where id = v_placeholder_id;

            -- 第 8 步（#811）：认领之后把账本内显示名设为待邀请成员的名字。
            -- 放在认领之后，占位已退出未认领名字范围，不与成员名唯一规则自相矛盾。
            -- 显示设置行由成员插入触发器建立，只补写名字、保留颜色；
            -- 行不存在时按同一颜色规则补建。只改账本内显示名，不改 app_user.display_name。
            insert into public.ledger_member_display_setting (
                ledger_id,
                user_id,
                display_name,
                display_color,
                created_by,
                updated_by
            ) values (
                v_ledger_id,
                v_user_id,
                v_placeholder.display_name,
                public.get_next_ledger_member_display_color(v_ledger_id),
                v_user_id,
                v_user_id
            )
            on conflict (ledger_id, user_id) do update set
                display_name = excluded.display_name,
                updated_by = v_user_id;

            v_result := 'claimed';
        end if;
    end if;

    update public.app_user
       set current_ledger_id = v_invite.ledger_id,
           updated_by = v_user_id
     where id = v_user_id
       and status = 'active';

    if not found then
        raise exception 'user_inactive'
            using errcode = '42501', detail = 'user_inactive';
    end if;

    return query select v_ledger.id, v_ledger.name, v_result, v_placeholder_id;
end;
$$;


ALTER FUNCTION "public"."accept_ledger_invite"("p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."account_has_transactions"("p_ledger_id" "uuid", "p_account_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    -- 视图为 security_invoker，只在 SECURITY DEFINER 上下文中调用，
    -- 不受 RLS 隐藏已作废记录的影响。
    select exists (
        select 1
        from public.transaction_account_movement m
        where m.ledger_id = p_ledger_id
          and m.account_id = p_account_id
    );
$$;


ALTER FUNCTION "public"."account_has_transactions"("p_ledger_id" "uuid", "p_account_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_merchant_presets"("p_ledger_id" "uuid", "p_payload" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();

    v_item jsonb;
    v_tag jsonb;
    v_tag_key text;
    v_tag_id uuid;
    v_tag_ids uuid[];
    v_merchant_id uuid;
    v_count integer := 0;
begin
    if v_user_id is null then
        raise exception 'auth_required' using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501', detail = 'permission_denied';
    end if;

    -- 与商家 / 标签排序使用同一账本锁，两个并发批次不会重复创建商家或标签。
    perform pg_advisory_xact_lock(hashtext(p_ledger_id::text));
    perform l.id
      from public.ledger l
     where l.id = p_ledger_id and l.is_archived = false and l.setup_status = 'completed'
       for update;

    -- 等待锁期间成员权限可能已改变，必须再次校验。
    if not found or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501', detail = 'permission_denied';
    end if;
    if exists (select 1 from jsonb_array_elements(p_payload -> 'merchants') m
        where jsonb_typeof(m -> 'matchNames') is distinct from 'array'
           or jsonb_array_length(m -> 'matchNames') = 0
           or jsonb_array_length(m -> 'matchNames') > 21) then
        raise exception 'merchant_preset_invalid' using errcode = '22023', detail = 'merchant_preset_invalid';
    end if;

    -- 复用向导 payload 的结构、官网 / 头像、别名与标签引用校验。
    perform public.validate_ledger_setup_completion_payload(p_payload);

    for v_item in select value from jsonb_array_elements(p_payload -> 'merchants') loop
        -- 仅有效商家与有效别名参与判重，归档等同删除；已存在的资料完全不修改。
        if exists (
            select 1
              from public.merchant m
             where m.ledger_id = p_ledger_id
               and m.is_archived = false
               and (lower(btrim(m.name)) = lower(btrim(v_item ->> 'name')) or exists (
                   select 1
                     from (
                         select value as name from jsonb_array_elements_text(v_item -> 'matchNames')
                     ) preset
                    where lower(btrim(preset.name)) = lower(btrim(m.name))
                       or exists (
                           select 1 from public.merchant_alias a
                            where a.merchant_id = m.id
                              and a.is_archived = false
                              and lower(btrim(a.alias)) = lower(btrim(preset.name))
                       )
               ))
        ) then
            continue;
        end if;

        v_tag_ids := '{}'::uuid[];
        for v_tag_key in select value from jsonb_array_elements_text(v_item -> 'tagKeys') loop
            select value into v_tag from jsonb_array_elements(p_payload -> 'merchantTags')
             where value ->> 'key' = v_tag_key;
            select t.id into v_tag_id from public.merchant_tags t
             where t.ledger_id = p_ledger_id and t.is_archived = false
               and lower(btrim(t.name)) = lower(btrim(v_tag ->> 'name'))
             order by t.created_at, t.id limit 1;
            if v_tag_id is null then
                v_tag_id := public.create_merchant_tag(p_ledger_id, v_tag ->> 'name', v_tag ->> 'icon');
            end if;
            v_tag_ids := array_append(v_tag_ids, v_tag_id);
        end loop;

        v_merchant_id := public.create_merchant_with_tags(
            p_ledger_id => p_ledger_id,
            p_name => v_item ->> 'name',
            p_website_url => v_item ->> 'websiteUrl',
            p_note => null,
            p_tag_ids => v_tag_ids,
            p_icon_url => v_item ->> 'iconUrl'
        );
        insert into public.merchant_alias (merchant_id, alias, locale, sort_order, created_by, updated_by)
        select v_merchant_id, btrim(a.value ->> 'alias'), nullif(btrim(a.value ->> 'locale'), ''),
               a.ordinality - 1, v_user_id, v_user_id
          from jsonb_array_elements(v_item -> 'aliases') with ordinality a(value, ordinality);
        v_count := v_count + 1;
    end loop;
    return v_count;
end;
$$;


ALTER FUNCTION "public"."add_merchant_presets"("p_ledger_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."account" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "type" "text" NOT NULL,
    "currency" "text" DEFAULT 'JPY'::"text" NOT NULL,
    "initial_balance" numeric(14,2) DEFAULT 0 NOT NULL,
    "current_balance" numeric(14,2) DEFAULT 0 NOT NULL,
    "closing_day" integer,
    "payment_due_day" integer,
    "credit_limit" numeric(14,2),
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "website_url" "text",
    "icon_url" "text",
    "card_last_digits" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "is_disabled" boolean DEFAULT false NOT NULL,
    CONSTRAINT "account_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "account_card_last_digits_check" CHECK ((("cardinality"("card_last_digits") <= 10) AND ("array_to_string"("card_last_digits", ','::"text") ~ '^([0-9]{4}(,[0-9]{4})*)?$'::"text"))),
    CONSTRAINT "account_closing_day_check" CHECK ((("closing_day" IS NULL) OR (("closing_day" >= 1) AND ("closing_day" <= 31)))),
    CONSTRAINT "account_credit_limit_check" CHECK ((("credit_limit" IS NULL) OR ("credit_limit" > (0)::numeric))),
    CONSTRAINT "account_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "account_icon_url_check" CHECK ((("icon_url" IS NULL) OR ("icon_url" ~ '^https://'::"text") OR ("icon_url" ~ '^kura:[a-z0-9-]+$'::"text"))),
    CONSTRAINT "account_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "account_payment_due_day_check" CHECK ((("payment_due_day" IS NULL) OR (("payment_due_day" >= 1) AND ("payment_due_day" <= 31)))),
    CONSTRAINT "account_type_check" CHECK (("type" = ANY (ARRAY['cash'::"text", 'bank'::"text", 'credit_card'::"text", 'e_money'::"text", 'other'::"text"]))),
    CONSTRAINT "account_website_url_check" CHECK ((("website_url" IS NULL) OR ("website_url" ~ '^https?://'::"text")))
);


ALTER TABLE "public"."account" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_account_balance_delta"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_delta" numeric, "p_updated_by" "uuid" DEFAULT NULL::"uuid") RETURNS "public"."account"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_account public.account;
begin
    if p_delta is null then
        raise exception '账户余额变动值不能为空';
    end if;

    -- 当前事务内临时允许受控余额更新
    perform set_config('app.allow_account_balance_update', 'true', true);

    update public.account
    set
        current_balance = current_balance + p_delta,
        updated_by = p_updated_by
    where id = p_account_id
      and ledger_id = p_ledger_id
      and is_archived = false
    returning * into v_account;

    if not found then
        raise exception '账户不存在、账本不匹配或账户已归档';
    end if;

    return v_account;
end;
$$;


ALTER FUNCTION "public"."apply_account_balance_delta"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_delta" numeric, "p_updated_by" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_manual_settlement_to_expense"("p_ledger_id" "uuid", "p_target_id" "uuid", "p_manually_settled" boolean, "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_previous_income_link_edit_flow text := current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow text := current_setting('kuranote.reimbursement_link_flow', true);
begin
    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);
    update public.transaction_item
    set manually_settled = p_manually_settled,
        updated_by = p_user_id,
        updated_at = now()
    where ledger_id = p_ledger_id and id = p_target_id
      and manually_settled is distinct from p_manually_settled;
    perform public.recalculate_transaction_item_settlement_status(p_ledger_id, p_target_id);
    perform set_config('kuranote.reimbursement_link_flow', coalesce(v_previous_reimbursement_link_flow, 'off'), true);
    perform set_config('kuranote.income_link_edit_flow', coalesce(v_previous_income_link_edit_flow, 'off'), true);
end;
$$;


ALTER FUNCTION "public"."apply_manual_settlement_to_expense"("p_ledger_id" "uuid", "p_target_id" "uuid", "p_manually_settled" boolean, "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_transaction_item_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_item" "jsonb", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_income_amount numeric;
    v_income_category_type text;
    v_income_currency text;
    v_income_at timestamptz;
    v_reimbursement_target_id uuid;
    v_reimbursement_target_type text;
    v_reimbursement_target_currency text;
    v_reimbursement_target_status public.transaction_item_special_status;
    v_reimbursement_amount numeric;
    v_refund_target_id uuid;
    v_refund_target_type text;
    v_refund_target_currency text;
    v_refund_amount numeric;
    v_special_status_enabled boolean;
    v_manually_settled boolean := false;
    v_manually_settled_supplied boolean := p_item ? 'manuallySettled';
    v_target_id uuid;
begin
    if v_manually_settled_supplied then
        begin
            v_manually_settled := coalesce(nullif(p_item ->> 'manuallySettled', '')::boolean, false);
        exception
            when invalid_text_representation then
                raise exception 'manual_settlement_invalid'
                    using errcode = '22023', detail = 'manual_settlement_invalid';
        end;
    end if;

    begin
        v_refund_target_id := nullif(p_item ->> 'refundedItemId', '')::uuid;
    exception
        when invalid_text_representation then
            raise exception 'refunded_item_invalid'
                using errcode = '22023', detail = 'refunded_item_invalid';
    end;

    begin
        v_reimbursement_target_id :=
            nullif(p_item ->> 'reimbursementItemId', '')::uuid;
    exception
        when invalid_text_representation then
            raise exception 'reimbursement_item_invalid'
                using errcode = '22023', detail = 'reimbursement_item_invalid';
    end;

    if v_reimbursement_target_id is null and v_refund_target_id is null then
        if v_manually_settled then
            raise exception 'manual_settlement_invalid'
                using errcode = '22023', detail = 'manual_settlement_invalid';
        end if;
        return;
    end if;

    select l.transaction_item_special_status_enabled
    into v_special_status_enabled
    from public.ledger l
    where l.id = p_ledger_id
    for update;

    if v_special_status_enabled is distinct from true then
        raise exception 'special_status_invalid'
            using errcode = '22023', detail = 'special_status_invalid';
    end if;

    select ti.amount, c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id), tr.transaction_at
    into v_income_amount, v_income_category_type, v_income_currency, v_income_at
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
     and tr.status = 'active'
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.id = p_income_item_id
      and ti.ledger_id = p_ledger_id;

    if v_income_category_type is distinct from 'income' then
        raise exception 'income_link_category_invalid'
            using errcode = '22023', detail = 'income_link_category_invalid';
    end if;

    if v_reimbursement_target_id is not null and v_refund_target_id is not null then
        raise exception 'income_link_conflict'
            using errcode = '22023', detail = 'income_link_conflict';
    end if;

    if v_reimbursement_target_id is not null then
        select ti.special_status, c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id)
        into
            v_reimbursement_target_status,
            v_reimbursement_target_type,
            v_reimbursement_target_currency
        from public.transaction_item ti
        join public.transaction_record tr
          on tr.id = ti.transaction_record_id
         and tr.ledger_id = ti.ledger_id
         and tr.status = 'active'
        join public.category c
          on c.id = ti.category_id
         and c.ledger_id = ti.ledger_id
        where ti.ledger_id = p_ledger_id
          and ti.id = v_reimbursement_target_id
        for update of ti, tr;

        if not found
           or v_reimbursement_target_type is distinct from 'expense'
           or v_reimbursement_target_status is null
           or v_reimbursement_target_status not in (
               'pending_reimbursement',
               'reimbursed',
               'reimbursement_surplus'
           ) then
            raise exception 'reimbursement_item_invalid'
                using errcode = 'P0001', detail = 'reimbursement_item_invalid';
        end if;

        if public.exchange_rate_on(v_income_currency, v_reimbursement_target_currency, public.transaction_record_local_date(v_income_at)) is null then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;

        if exists (
            select 1
            from public.transaction_item_refund_link link
            where link.ledger_id = p_ledger_id
              and link.refund_income_item_id = p_income_item_id
        ) then
            raise exception 'income_link_conflict'
                using errcode = '22023', detail = 'income_link_conflict';
        end if;

        v_reimbursement_amount := v_income_amount;

        insert into public.transaction_item_reimbursement_link (
            ledger_id,
            target_expense_item_id,
            reimbursement_income_item_id,
            reimbursement_amount,
            created_by
        ) values (
            p_ledger_id,
            v_reimbursement_target_id,
            p_income_item_id,
            v_reimbursement_amount,
            p_user_id
        );

        if v_reimbursement_amount > 0 then
            perform public.recalculate_transaction_item_settlement_status(p_ledger_id, v_reimbursement_target_id);
        end if;
    end if;

    if v_refund_target_id is not null then
        if v_income_amount < 0 then
            raise exception 'refund_allocation_invalid'
                using errcode = '22023', detail = 'refund_allocation_invalid';
        end if;

        select c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id)
        into v_refund_target_type, v_refund_target_currency
        from public.transaction_item ti
        join public.transaction_record tr
          on tr.id = ti.transaction_record_id
         and tr.ledger_id = ti.ledger_id
         and tr.status = 'active'
        join public.category c
          on c.id = ti.category_id
         and c.ledger_id = ti.ledger_id
        where ti.ledger_id = p_ledger_id
          and ti.id = v_refund_target_id
        for update of ti, tr;

        if not found or v_refund_target_type is distinct from 'expense' then
            raise exception 'refunded_item_invalid'
                using errcode = '22023', detail = 'refunded_item_invalid';
        end if;

        if public.exchange_rate_on(v_income_currency, v_refund_target_currency, public.transaction_record_local_date(v_income_at)) is null then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;

        if exists (
            select 1
            from public.transaction_item_reimbursement_link link
            where link.ledger_id = p_ledger_id
              and link.reimbursement_income_item_id = p_income_item_id
        ) then
            raise exception 'income_link_conflict'
                using errcode = '22023', detail = 'income_link_conflict';
        end if;

        v_refund_amount := v_income_amount;

        insert into public.transaction_item_refund_link (
            ledger_id,
            refunded_item_id,
            refund_income_item_id,
            refund_amount,
            created_by
        ) values (
            p_ledger_id,
            v_refund_target_id,
            p_income_item_id,
            v_refund_amount,
            p_user_id
        );
    end if;

    if v_manually_settled_supplied then
        v_target_id := coalesce(v_reimbursement_target_id, v_refund_target_id);
        perform public.apply_manual_settlement_to_expense(
            p_ledger_id, v_target_id, v_manually_settled, p_user_id
        );
    end if;
end;
$$;


ALTER FUNCTION "public"."apply_transaction_item_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_item" "jsonb", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."archive_merchant_tag"("p_ledger_id" "uuid", "p_tag_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id)
       or not exists (
           select 1
           from public.ledger l
           where l.id = p_ledger_id and l.is_archived = false
       ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    update public.merchant_tags mt
       set is_archived = true,
           archived_at = now(),
           archived_by = v_user_id
     where mt.id = p_tag_id
       and mt.ledger_id = p_ledger_id
       and mt.is_archived = false;

    if not found then
        return false;
    end if;

    delete from public.merchant_tag_links mtl
    where mtl.tag_id = p_tag_id;

    return true;
end;
$$;


ALTER FUNCTION "public"."archive_merchant_tag"("p_ledger_id" "uuid", "p_tag_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."assign_ledger_member_default_display_color"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_actor_id uuid;
    v_display_name text;
begin
    if new.status <> 'active' then
        return new;
    end if;

    if tg_op = 'UPDATE' and old.status = 'active' then
        return new;
    end if;

    -- 同一账本的并发加入流程串行分配颜色，避免两名成员同时拿到同一个空闲色。
    perform 1
    from public.ledger l
    where l.id = new.ledger_id
    for update;

    v_actor_id = coalesce(auth.uid(), new.created_by, new.user_id);

    select btrim(au.display_name)
      into v_display_name
      from public.app_user au
     where au.id = new.user_id;

    insert into public.ledger_member_display_setting (
        ledger_id,
        user_id,
        display_name,
        display_color,
        created_by,
        updated_by
    ) values (
        new.ledger_id,
        new.user_id,
        v_display_name,
        public.get_next_ledger_member_display_color(new.ledger_id),
        v_actor_id,
        v_actor_id
    )
    on conflict (ledger_id, user_id) do nothing;

    return new;
end;
$$;


ALTER FUNCTION "public"."assign_ledger_member_default_display_color"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."assign_ledger_member_default_display_color"() IS '成员首次成为 active 时自动建立账本内显示设置（显示色与当时的账号昵称）。';



CREATE OR REPLACE FUNCTION "public"."authenticate_api_token"("p_token_hash" "text") RETURNS TABLE("token_id" "uuid", "user_id" "uuid", "ledger_id" "uuid", "can_write" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_token public.api_token%rowtype;
begin
    select t.* into v_token
    from public.api_token t
    where t.token_hash = p_token_hash
      and t.revoked_at is null
      and (t.expires_at is null or t.expires_at > now());

    if not found then
        return;
    end if;

    if not exists (
        select 1
        from public.ledger_member lm
        join public.app_user au on au.id = lm.user_id
        where lm.ledger_id = v_token.ledger_id
          and lm.user_id = v_token.user_id
          and lm.status = 'active'
          and au.status = 'active'
    ) then
        return;
    end if;

    if v_token.last_used_at is null or v_token.last_used_at < now() - interval '1 minute' then
        update public.api_token
        set last_used_at = now()
        where id = v_token.id;
    end if;

    return query select v_token.id, v_token.user_id, v_token.ledger_id, v_token.can_write;
end;
$$;


ALTER FUNCTION "public"."authenticate_api_token"("p_token_hash" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."bootstrap_ledger_owner_member"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform set_config('app.allow_ledger_owner_bootstrap', 'true', true);

    insert into public.ledger_member (
        ledger_id,
        user_id,
        role,
        status,
        invited_by,
        invited_at,
        joined_at,
        created_by,
        updated_by
    )
    values (
        p_ledger_id,
        p_user_id,
        'owner',
        'active',
        p_user_id,
        now(),
        now(),
        p_user_id,
        p_user_id
    );

    perform set_config('app.allow_ledger_owner_bootstrap', 'false', true);
end;
$$;


ALTER FUNCTION "public"."bootstrap_ledger_owner_member"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."calculate_transaction_item_remaining_offset_amount"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") RETURNS numeric
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select target.amount - coalesce((
        select sum(a.converted_amount)
        from public.transaction_link_allocations(p_ledger_id, p_target_expense_item_id) a
    ), 0::numeric)
    from public.transaction_item target
    join public.transaction_record record
      on record.id = target.transaction_record_id
     and record.ledger_id = target.ledger_id and record.status = 'active'
    where target.ledger_id = p_ledger_id
      and target.id = p_target_expense_item_id;
$$;


ALTER FUNCTION "public"."calculate_transaction_item_remaining_offset_amount"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_entity_activity"("p_target_type" "text", "p_target_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_tx xid8 := pg_current_xact_id();
    v_actor uuid := auth.uid();
    v_ledger_id uuid;
    v_state public.ledger_entity_activity_state;
    v_has_state boolean;
    v_after jsonb;
    v_change text;
    v_activity_id uuid;
    v_undo_of uuid := nullif(current_setting('kuranote.activity_undo_of', true), '')::uuid;
begin
    if p_target_id is null then
        return;
    end if;

    v_ledger_id := case p_target_type
        when 'merchant' then (select m.ledger_id from public.merchant m where m.id = p_target_id)
        when 'category' then (select c.ledger_id from public.category c where c.id = p_target_id)
        when 'account' then (select a.ledger_id from public.account a where a.id = p_target_id)
        when 'merchant_tag' then (select mt.ledger_id from public.merchant_tags mt where mt.id = p_target_id)
    end;
    if v_ledger_id is null then
        return;
    end if;

    select * into v_state
    from public.ledger_entity_activity_state s
    where s.target_type = p_target_type and s.target_id = p_target_id;
    v_has_state := found;

    -- 同一事务里同一个对象只处理一次。
    if v_has_state and v_state.tx_id = v_tx then
        return;
    end if;

    v_after := public.ledger_entity_activity_snapshot(p_target_type, p_target_id);

    insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
    values (p_target_type, p_target_id, v_ledger_id, v_after, v_tx)
    on conflict (target_type, target_id) do update
        set snapshot = excluded.snapshot, tx_id = excluded.tx_id;

    if v_actor is null then
        return;
    end if;
    if v_has_state and v_state.snapshot = v_after then
        return;
    end if;
    -- 建账本（含完成设置向导）时一起建的分类、账户、商家不逐个记录。
    if not v_has_state and exists (
        select 1 from public.ledger l
        where l.id = v_ledger_id
          and (l.setup_status <> 'completed' or l.created_at = now() or l.updated_at = now())
    ) then
        return;
    end if;
    -- 自己的导入进行中：导入建 / 改的商家等由导入摘要代表。
    if exists (
        select 1 from public.import_job j
        where j.ledger_id = v_ledger_id
          and j.created_by = v_actor
          and j.status in ('preparing', 'running')
    ) then
        return;
    end if;

    v_change := case
        when not v_has_state then 'create'
        when not coalesce((v_state.snapshot ->> 'archived')::boolean, false)
             and coalesce((v_after ->> 'archived')::boolean, false) then 'delete'
        when coalesce((v_state.snapshot ->> 'archived')::boolean, false)
             and not coalesce((v_after ->> 'archived')::boolean, false) then 'restore'
        else 'update'
    end;
    if v_change = 'create' and coalesce((v_after ->> 'archived')::boolean, false) then
        return;
    end if;

    insert into public.ledger_activity (ledger_id, actor_user_id, tx_id, undo_of)
    values (v_ledger_id, v_actor, v_tx, v_undo_of)
    on conflict (tx_id, ledger_id) do update set tx_id = excluded.tx_id
    returning id into v_activity_id;

    insert into public.ledger_activity_target (activity_id, target_type, target_id, change, before, after, summary)
    values (
        v_activity_id,
        p_target_type,
        p_target_id,
        v_change,
        case when v_has_state then v_state.snapshot end,
        v_after,
        jsonb_build_object(
            'before', public.ledger_entity_activity_summary(
                p_target_type, case when v_has_state then v_state.snapshot end
            ),
            'after', public.ledger_entity_activity_summary(p_target_type, v_after)
        )
    )
    on conflict do nothing;
end;
$$;


ALTER FUNCTION "public"."capture_entity_activity"("p_target_type" "text", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_entity_activity_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_row jsonb := to_jsonb(coalesce(new, old));
begin
    case tg_table_name
        when 'merchant' then
            perform public.capture_entity_activity('merchant', (v_row ->> 'id')::uuid);
        when 'merchant_alias' then
            perform public.capture_entity_activity('merchant', (v_row ->> 'merchant_id')::uuid);
        when 'merchant_tag_links' then
            perform public.capture_entity_activity('merchant', (v_row ->> 'merchant_id')::uuid);
        when 'merchant_tags' then
            perform public.capture_entity_activity('merchant_tag', (v_row ->> 'id')::uuid);
        when 'category' then
            perform public.capture_entity_activity('category', (v_row ->> 'id')::uuid);
        when 'account' then
            perform public.capture_entity_activity('account', (v_row ->> 'id')::uuid);
        when 'account_holder' then
            perform public.capture_entity_activity('account', (v_row ->> 'account_id')::uuid);
    end case;
    return null;
end;
$$;


ALTER FUNCTION "public"."capture_entity_activity_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_import_job_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_activity_id uuid;
    v_summary jsonb := public.import_job_activity_summary(new);
    v_change text;
begin
    if new.finished_at is not null and old.finished_at is null then
        update public.ledger_activity_target t
        set summary = jsonb_build_object('before', null, 'after', v_summary)
        where t.target_type = 'import' and t.target_id = new.id and t.change = 'create';
        if found then
            return null;
        end if;
        v_change := 'create';
    elsif new.undone_at is not null and old.undone_at is null then
        v_change := 'delete';
    else
        return null;
    end if;

    insert into public.ledger_activity (ledger_id, actor_user_id, tx_id)
    values (new.ledger_id, coalesce(auth.uid(), new.created_by), pg_current_xact_id())
    on conflict (tx_id, ledger_id) do update set tx_id = excluded.tx_id
    returning id into v_activity_id;

    insert into public.ledger_activity_target (activity_id, target_type, target_id, change, before, after, summary)
    values (
        v_activity_id,
        'import',
        new.id,
        v_change,
        null,
        null,
        jsonb_build_object(
            'before', case when v_change = 'delete' then v_summary end,
            'after', case when v_change = 'create' then v_summary end
        )
    )
    on conflict do nothing;
    return null;
end;
$$;


ALTER FUNCTION "public"."capture_import_job_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_setting_activity"("p_target_type" "text", "p_target_id" "uuid", "p_ledger_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_tx xid8 := pg_current_xact_id();
    v_actor uuid := auth.uid();
    v_state public.ledger_entity_activity_state;
    v_has_state boolean;
    v_after jsonb;
    v_before jsonb;
    v_change text;
    v_activity_id uuid;
begin
    if p_target_id is null or p_ledger_id is null then
        return;
    end if;
    -- 删账本时账本已不在，不处理。
    if not exists (select 1 from public.ledger l where l.id = p_ledger_id) then
        return;
    end if;

    select * into v_state
    from public.ledger_entity_activity_state s
    where s.target_type = p_target_type and s.target_id = p_target_id;
    v_has_state := found;

    if v_has_state and v_state.tx_id = v_tx then
        return;
    end if;

    v_before := case when v_has_state then v_state.snapshot end;
    v_after := public.ledger_setting_activity_snapshot(p_target_type, p_target_id);

    if v_after is null then
        -- 行已删除（如删掉待邀请成员时一起删的邀请）：丢掉快照，按删除处理。
        delete from public.ledger_entity_activity_state s
        where s.target_type = p_target_type and s.target_id = p_target_id;
        if not v_has_state or p_target_type = 'ledger' then
            return;
        end if;
    else
        insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
        values (p_target_type, p_target_id, p_ledger_id, v_after, v_tx)
        on conflict (target_type, target_id) do update
            set snapshot = excluded.snapshot, tx_id = excluded.tx_id;
    end if;

    if v_actor is null then
        return;
    end if;
    if v_before is not distinct from v_after then
        return;
    end if;
    -- 建账本时一起建的所有者等不记录。
    if exists (
        select 1 from public.ledger l
        where l.id = p_ledger_id and (l.created_at = now() or l.setup_status <> 'completed')
    ) and p_target_type <> 'ledger' then
        return;
    end if;

    v_change := case p_target_type
        when 'ledger' then case when v_before is null then null else 'update' end
        when 'member' then case
            when v_after is null then
                case when v_before ->> 'status' = 'active' then 'delete' end
            when v_after ->> 'status' = 'active' and coalesce(v_before ->> 'status', '') <> 'active' then 'create'
            when v_before ->> 'status' = 'active' and v_after ->> 'status' <> 'active' then 'delete'
            when v_before ->> 'status' = 'active' and v_before ->> 'role' <> v_after ->> 'role' then 'update'
        end
        when 'invite' then case
            when v_after is null then
                case when v_before ->> 'status' = 'pending' then 'delete' end
            when v_after ->> 'status' = 'pending' and v_before is null then 'create'
            when v_before ->> 'status' = 'pending' and v_after ->> 'status' = 'revoked' then 'delete'
        end
        when 'recurring' then case
            when v_before is null then 'create'
            when v_after is null then 'delete'
            else 'update'
        end
    end;
    -- 只改了昵称、邀请被接受（由成员加入记录）等不单独记录。
    if v_change is null then
        return;
    end if;

    insert into public.ledger_activity (ledger_id, actor_user_id, tx_id)
    values (p_ledger_id, v_actor, v_tx)
    on conflict (tx_id, ledger_id) do update set tx_id = excluded.tx_id
    returning id into v_activity_id;

    insert into public.ledger_activity_target (activity_id, target_type, target_id, change, before, after, summary)
    values (
        v_activity_id,
        p_target_type,
        p_target_id,
        v_change,
        v_before,
        v_after,
        jsonb_build_object(
            'before', public.ledger_setting_activity_summary(v_before, v_after),
            'after', public.ledger_setting_activity_summary(v_after, v_before)
        )
    )
    on conflict do nothing;
end;
$$;


ALTER FUNCTION "public"."capture_setting_activity"("p_target_type" "text", "p_target_id" "uuid", "p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_setting_activity_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_row jsonb := to_jsonb(coalesce(new, old));
begin
    case tg_table_name
        when 'ledger' then
            perform public.capture_setting_activity('ledger', (v_row ->> 'id')::uuid, (v_row ->> 'id')::uuid);
        when 'ledger_member' then
            perform public.capture_setting_activity(
                'member', (v_row ->> 'id')::uuid, (v_row ->> 'ledger_id')::uuid
            );
        when 'ledger_invite' then
            perform public.capture_setting_activity(
                'invite', (v_row ->> 'id')::uuid, (v_row ->> 'ledger_id')::uuid
            );
        when 'recurring_entry' then
            perform public.capture_setting_activity(
                'recurring', (v_row ->> 'id')::uuid, (v_row ->> 'ledger_id')::uuid
            );
    end case;
    return null;
end;
$$;


ALTER FUNCTION "public"."capture_setting_activity_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_transaction_activity_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_new jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
    v_old jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
    v_record_id uuid;
begin
    if tg_table_name = 'transaction_record' then
        perform public.capture_transaction_record_activity((coalesce(v_new, v_old) ->> 'id')::uuid);
    elsif tg_table_name in ('transaction_item', 'transaction_payment', 'transaction_attachment') then
        perform public.capture_transaction_record_activity((v_new ->> 'transaction_record_id')::uuid);
        perform public.capture_transaction_record_activity((v_old ->> 'transaction_record_id')::uuid);
    else
        -- 退款 / 报销关联：两端记录都处理。
        for v_record_id in
            select ti.transaction_record_id
            from public.transaction_item ti
            where ti.id in (
                (coalesce(v_new, v_old) ->> 'refunded_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'refund_income_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'target_expense_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'reimbursement_income_item_id')::uuid
            )
        loop
            perform public.capture_transaction_record_activity(v_record_id);
        end loop;
    end if;
    return null;
end;
$$;


ALTER FUNCTION "public"."capture_transaction_activity_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_transaction_record_activity"("p_record_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_tx xid8 := pg_current_xact_id();
    v_actor uuid := auth.uid();
    v_record public.transaction_record;
    v_state public.transaction_record_activity_state;
    v_has_state boolean;
    v_after jsonb;
    v_change text;
    v_activity_id uuid;
    v_undo_of uuid := nullif(current_setting('kuranote.activity_undo_of', true), '')::uuid;
begin
    if p_record_id is null then
        return;
    end if;

    select * into v_record from public.transaction_record r where r.id = p_record_id;
    if not found then
        return;
    end if;

    select * into v_state
    from public.transaction_record_activity_state s
    where s.transaction_record_id = p_record_id;
    v_has_state := found;

    if v_has_state and v_state.tx_id = v_tx then
        return;
    end if;

    v_after := public.transaction_record_activity_snapshot(p_record_id);

    insert into public.transaction_record_activity_state (transaction_record_id, ledger_id, snapshot, tx_id)
    values (p_record_id, v_record.ledger_id, v_after, v_tx)
    on conflict (transaction_record_id) do update
        set snapshot = excluded.snapshot, tx_id = excluded.tx_id;

    if v_actor is null then
        return;
    end if;
    if v_has_state and v_state.snapshot = v_after then
        return;
    end if;
    -- 只记录这次操作直接改到的记录；被关联记录连带重算状态的不单独记录。
    if v_record.updated_at <> now()
       and not (v_has_state and public.transaction_record_activity_reference_only(v_state.snapshot, v_after)) then
        return;
    end if;
    if exists (
        select 1
        from public.import_job_unit u
        join public.import_job j on j.id = u.job_id
        where u.transaction_record_id = p_record_id
          and j.undo_started_at is not null
    ) then
        return;
    end if;

    v_change := case
        when not v_has_state then 'create'
        when v_state.snapshot ->> 'status' = 'active' and v_after ->> 'status' = 'deleted' then 'delete'
        when v_state.snapshot ->> 'status' = 'deleted' and v_after ->> 'status' = 'active' then 'restore'
        else 'update'
    end;
    if v_change = 'create' and v_after ->> 'status' <> 'active' then
        return;
    end if;

    insert into public.ledger_activity (ledger_id, actor_user_id, tx_id, undo_of)
    values (v_record.ledger_id, v_actor, v_tx, v_undo_of)
    on conflict (tx_id, ledger_id) do update set tx_id = excluded.tx_id
    returning id into v_activity_id;

    insert into public.ledger_activity_target (activity_id, target_type, target_id, change, before, after, summary)
    values (
        v_activity_id,
        'transaction_record',
        p_record_id,
        v_change,
        case when v_has_state then v_state.snapshot end,
        v_after,
        jsonb_build_object(
            'before', public.transaction_record_activity_summary(case when v_has_state then v_state.snapshot end),
            'after', public.transaction_record_activity_summary(v_after)
        )
    )
    on conflict do nothing;
end;
$$;


ALTER FUNCTION "public"."capture_transaction_record_activity"("p_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_income_system_category_link"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_table_name = 'transaction_item' then
        perform public.validate_income_system_category_link(
            coalesce(new.ledger_id, old.ledger_id),
            coalesce(new.id, old.id)
        );
    elsif tg_table_name = 'transaction_item_refund_link' then
        perform public.validate_income_system_category_link(
            coalesce(new.ledger_id, old.ledger_id),
            coalesce(new.refund_income_item_id, old.refund_income_item_id)
        );
    else
        perform public.validate_income_system_category_link(
            coalesce(new.ledger_id, old.ledger_id),
            coalesce(new.reimbursement_income_item_id, old.reimbursement_income_item_id)
        );
    end if;
    if tg_op = 'DELETE' then return old; end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."check_income_system_category_link"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_ledger_activity"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_purged jsonb;
    v_cleared integer;
    v_deleted integer;
begin
    v_purged := public.purge_deleted_ledger_data();

    update public.ledger_activity_target t
    set before = null, after = null
    from public.ledger_activity a
    where a.id = t.activity_id
      and a.created_at < now() - make_interval(days => public.ledger_activity_undo_days())
      and (t.before is not null or t.after is not null);
    get diagnostics v_cleared = row_count;

    delete from public.ledger_activity a
    where a.created_at < now() - interval '90 days';
    get diagnostics v_deleted = row_count;

    return jsonb_build_object('cleared', v_cleared, 'deleted', v_deleted, 'purged', v_purged);
end;
$$;


ALTER FUNCTION "public"."cleanup_ledger_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_ledger_member_display_setting_on_member_leave"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if old.status = 'active' and new.status <> 'active' then
        delete from public.ledger_member_display_setting setting
        where setting.ledger_id = old.ledger_id
          and setting.user_id = old.user_id;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."cleanup_ledger_member_display_setting_on_member_leave"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."clear_transaction_item_income_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_income_category_type text;
    v_reimbursement_target_ids uuid[] := array[]::uuid[];
    v_target_ids uuid[] := array[]::uuid[];
    v_previous_income_link_edit_flow text :=
        current_setting('kuranote.income_link_edit_flow', true);
begin
    perform 1
    from public.ledger l
    where l.id = p_ledger_id
    for update;

    select coalesce(
        array_agg(link.target_expense_item_id order by link.target_expense_item_id),
        array[]::uuid[]
    )
    into v_reimbursement_target_ids
    from public.transaction_item_reimbursement_link link
    where link.ledger_id = p_ledger_id
      and link.reimbursement_income_item_id = p_income_item_id;

    select coalesce(array_agg(target_id order by target_id), array[]::uuid[])
    into v_target_ids
    from (
        select link.target_expense_item_id as target_id
        from public.transaction_item_reimbursement_link link
        where link.ledger_id = p_ledger_id
          and link.reimbursement_income_item_id = p_income_item_id
        union
        select link.refunded_item_id
        from public.transaction_item_refund_link link
        where link.ledger_id = p_ledger_id
          and link.refund_income_item_id = p_income_item_id
    ) targets;

    perform 1
    from public.transaction_item item
    where item.ledger_id = p_ledger_id
      and item.id = any(array_append(v_target_ids, p_income_item_id))
    order by item.id
    for update;

    select c.type
    into v_income_category_type
    from public.transaction_item income_item
    join public.category c
      on c.id = income_item.category_id
     and c.ledger_id = income_item.ledger_id
    where income_item.id = p_income_item_id
      and income_item.ledger_id = p_ledger_id;

    if not found or v_income_category_type is distinct from 'income' then
        raise exception 'income_link_category_invalid'
            using errcode = '22023', detail = 'income_link_category_invalid';
    end if;

    perform set_config('kuranote.income_link_edit_flow', 'on', true);

    delete from public.transaction_item_reimbursement_link link
    where link.ledger_id = p_ledger_id
      and link.reimbursement_income_item_id = p_income_item_id;

    -- 保留旧实现的审计语义：清除报销关联后，目标支出的最后修改者仍记为本次操作者。
    update public.transaction_item target_item
    set updated_by = p_user_id,
        updated_at = now()
    where target_item.ledger_id = p_ledger_id
      and target_item.id = any(v_reimbursement_target_ids);

    delete from public.transaction_item_refund_link link
    where link.ledger_id = p_ledger_id
      and link.refund_income_item_id = p_income_item_id;

    perform set_config(
        'kuranote.income_link_edit_flow',
        coalesce(v_previous_income_link_edit_flow, 'off'),
        true
    );
end;
$$;


ALTER FUNCTION "public"."clear_transaction_item_income_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."commit_ledger_setup"("p_ledger_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text", "p_living_region" "text", "p_step" integer, "p_draft" "jsonb", "p_complete" boolean, "p_payload" "jsonb") RETURNS timestamp with time zone
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_ledger public.ledger;
    v_display public.ledger_member_display_setting;
    v_content_equal boolean;
    v_same_request boolean;
    v_inserted uuid;
    v_constraint text;
    v_updated_at timestamptz;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;
    if not public.current_app_user_is_active() then
        raise exception 'user_inactive'
            using errcode = '42501', detail = 'user_inactive';
    end if;
    perform public.validate_ledger_basic_info(
        p_name, p_base_currency, p_display_name, p_display_color
    );
    if p_living_region is null or p_living_region not in ('jp', 'cn') then
        raise exception 'ledger_setup_region_required'
            using errcode = '22023', detail = 'ledger_setup_region_required';
    end if;
    if p_step is null or p_step < 1 or p_step > 5
       or p_complete is null or (p_complete and p_step <> 5) then
        raise exception 'ledger_setup_step_invalid'
            using errcode = '22023', detail = 'ledger_setup_step_invalid';
    end if;
    if p_draft is null or jsonb_typeof(p_draft) <> 'object' then
        raise exception 'ledger_setup_draft_invalid'
            using errcode = '22023', detail = 'ledger_setup_draft_invalid';
    end if;
    if octet_length(p_draft::text) > public.ledger_setup_draft_max_bytes() then
        raise exception 'ledger_setup_draft_too_large'
            using errcode = '22023', detail = 'ledger_setup_draft_too_large';
    end if;
    if p_draft ->> 'templateRegion' is distinct from p_living_region then
        raise exception 'ledger_setup_region_mismatch'
            using errcode = '22023', detail = 'ledger_setup_region_mismatch';
    end if;

    -- 同一行 ID 上的重试与跨标签页写入使用 FOR UPDATE 串行化。
    select * into v_ledger from public.ledger
     where id = p_ledger_id for update;

    if v_ledger.id is null then
        if p_expected_updated_at is not null then
            raise exception 'ledger_setup_not_found'
                using errcode = '42501', detail = 'ledger_setup_not_found';
        end if;

        begin
            insert into public.ledger (
                id, name, base_currency, living_region, owner_user_id,
                setup_status, setup_step, setup_draft, created_by, updated_by
            ) values (
                p_ledger_id, btrim(p_name), upper(btrim(p_base_currency)),
                p_living_region, v_user_id, 'in_progress', p_step, p_draft,
                v_user_id, v_user_id
            )
            on conflict (id) do nothing
            returning id into v_inserted;
        exception when unique_violation then
            get stacked diagnostics v_constraint = constraint_name;
            if v_constraint = 'ledger_owner_in_progress_setup_key' then
                raise exception 'ledger_setup_in_progress_exists'
                    using errcode = '23505', detail = 'ledger_setup_in_progress_exists';
            end if;
            raise;
        end;

        if v_inserted is not null then
            perform public.bootstrap_ledger_owner_member(p_ledger_id, v_user_id);
            perform public.upsert_ledger_member_display_setting(
                p_ledger_id, v_user_id, p_display_name, p_display_color
            );
            if p_complete then
                perform public.complete_ledger_setup(p_ledger_id, p_payload);
            end if;
            select updated_at into v_updated_at
              from public.ledger where id = p_ledger_id;
            return v_updated_at;
        end if;

        -- 相同 UUID 的并发首次请求：另一个事务可能已提交，重新持锁读取。
        select * into v_ledger from public.ledger
         where id = p_ledger_id for update;
    end if;

    if v_ledger.id is null or v_ledger.owner_user_id is distinct from v_user_id
       or v_ledger.is_archived then
        raise exception 'ledger_setup_not_found'
            using errcode = '42501', detail = 'ledger_setup_not_found';
    end if;
    if v_ledger.setup_status = 'completed' then
        if p_complete then
            -- 已完成账本的相同 ID 重试不能再次初始化账户/商家。
            return v_ledger.updated_at;
        end if;
        raise exception 'ledger_setup_not_in_progress'
            using errcode = '23505', detail = 'ledger_setup_not_in_progress';
    end if;
    if v_ledger.setup_status <> 'in_progress' then
        raise exception 'ledger_setup_not_found'
            using errcode = '42501', detail = 'ledger_setup_not_found';
    end if;
    select * into v_display from public.ledger_member_display_setting
     where ledger_id = p_ledger_id and user_id = v_user_id;
    if v_display.user_id is null then
        raise exception 'ledger_setup_not_found'
            using errcode = '42501', detail = 'ledger_setup_not_found';
    end if;

    v_content_equal :=
        v_ledger.name = btrim(p_name)
        and v_ledger.base_currency = upper(btrim(p_base_currency))
        and v_ledger.living_region = p_living_region
        and v_ledger.setup_draft = p_draft
        and v_display.display_name = btrim(p_display_name)
        and v_display.display_color = btrim(p_display_color);
    v_same_request := v_content_equal and v_ledger.setup_step = p_step;

    if v_ledger.updated_at is distinct from p_expected_updated_at then
        -- 一次保存的响应丢失后以旧版本重试，只接受内容完全一致的请求。
        if not v_same_request then
            raise exception 'ledger_setup_conflict'
                using errcode = '40001', detail = 'ledger_setup_conflict';
        end if;
        if not p_complete then
            return v_ledger.updated_at;
        end if;
    end if;

    if not v_same_request then
        perform set_config('app.allow_ledger_setup_update', 'true', true);
        if v_content_equal then
            -- 无内容变化的退出只保存当前步骤，不重写完整草稿。
            update public.ledger
               set setup_step = p_step, updated_by = v_user_id
             where id = p_ledger_id;
        else
            update public.ledger
               set name = btrim(p_name),
                   base_currency = upper(btrim(p_base_currency)),
                   living_region = p_living_region,
                   setup_draft = p_draft,
                   setup_step = p_step,
                   updated_by = v_user_id
             where id = p_ledger_id;
            perform public.upsert_ledger_member_display_setting(
                p_ledger_id, v_user_id, p_display_name, p_display_color
            );
        end if;
        perform set_config('app.allow_ledger_setup_update', 'false', true);
    end if;

    if p_complete then
        -- 依赖的 complete RPC 在本事务内执行，任何一步失败都回滚本次修改。
        perform public.complete_ledger_setup(p_ledger_id, p_payload);
    end if;
    select updated_at into v_updated_at
      from public.ledger where id = p_ledger_id;
    return v_updated_at;
end;
$$;


ALTER FUNCTION "public"."commit_ledger_setup"("p_ledger_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text", "p_living_region" "text", "p_step" integer, "p_draft" "jsonb", "p_complete" boolean, "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_ledger_setup"("p_ledger_id" "uuid", "p_payload" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_ledger public.ledger;
    v_item record;
    v_account_id uuid;
    v_merchant_id uuid;
    v_tag_id uuid;
    v_tag_ids jsonb := '{}'::jsonb;
begin
    v_ledger := public.lock_current_user_setup_ledger(p_ledger_id);

    perform public.validate_ledger_setup_completion_payload(p_payload);
    if v_ledger.living_region is not null and p_payload ->> 'templateRegion' is distinct from v_ledger.living_region then
        raise exception 'ledger_setup_region_mismatch' using errcode = '22023', detail = 'ledger_setup_region_mismatch';
    end if;
    perform set_config('app.ledger_setup_completion_ledger_id', p_ledger_id::text, true);

    perform public.initialize_ledger_default_categories(p_ledger_id, v_user_id);

    for v_item in
        select a.v, a.ordinality
        from jsonb_array_elements(p_payload -> 'accounts') with ordinality a(v, ordinality)
        order by a.ordinality
    loop
        insert into public.account (
            ledger_id,
            name,
            type,
            currency,
            initial_balance,
            sort_order,
            created_by,
            updated_by
        ) values (
            p_ledger_id,
            btrim(v_item.v ->> 'name'),
            v_item.v ->> 'type',
            v_item.v ->> 'currency',
            0,
            v_item.ordinality - 1,
            v_user_id,
            v_user_id
        )
        returning id into v_account_id;

        insert into public.account_holder (
            ledger_id,
            account_id,
            user_id,
            role,
            created_by,
            updated_by
        ) values (
            p_ledger_id,
            v_account_id,
            v_user_id,
            'owner',
            v_user_id,
            v_user_id
        );
    end loop;

    for v_item in
        select t.v, t.ordinality
        from jsonb_array_elements(p_payload -> 'merchantTags') with ordinality t(v, ordinality)
        order by t.ordinality
    loop
        insert into public.merchant_tags (
            ledger_id,
            name,
            icon,
            sort_order,
            created_by
        ) values (
            p_ledger_id,
            btrim(v_item.v ->> 'name'),
            v_item.v ->> 'icon',
            v_item.ordinality - 1,
            v_user_id
        )
        returning id into v_tag_id;

        v_tag_ids := v_tag_ids || jsonb_build_object(v_item.v ->> 'key', v_tag_id);
    end loop;

    for v_item in
        select m.v, m.ordinality
        from jsonb_array_elements(p_payload -> 'merchants') with ordinality m(v, ordinality)
        order by m.ordinality
    loop
        insert into public.merchant (
            ledger_id,
            name,
            website_url,
            icon_url,
            sort_order,
            created_by,
            updated_by
        ) values (
            p_ledger_id,
            btrim(v_item.v ->> 'name'),
            v_item.v ->> 'websiteUrl',
            v_item.v ->> 'iconUrl',
            v_item.ordinality - 1,
            v_user_id,
            v_user_id
        )
        returning id into v_merchant_id;

        insert into public.merchant_alias (
            merchant_id,
            alias,
            locale,
            sort_order,
            created_by,
            updated_by
        )
        select
            v_merchant_id,
            btrim(a.v ->> 'alias'),
            nullif(btrim(a.v ->> 'locale'), ''),
            a.ordinality - 1,
            v_user_id,
            v_user_id
        from jsonb_array_elements(v_item.v -> 'aliases') with ordinality a(v, ordinality);

        insert into public.merchant_tag_links (merchant_id, tag_id)
        select v_merchant_id, (v_tag_ids ->> k.tag_key)::uuid
        from jsonb_array_elements_text(v_item.v -> 'tagKeys') k(tag_key);
    end loop;

    perform set_config('app.ledger_setup_completion_ledger_id', '', true);

    perform set_config('app.allow_ledger_setup_update', 'true', true);

    update public.ledger
       set transaction_item_special_status_enabled = (p_payload ->> 'specialStatusEnabled')::boolean,
           multi_account_payment_enabled = (p_payload ->> 'multiAccountPaymentEnabled')::boolean,
           setup_status = 'completed',
           setup_step = null,
           setup_draft = null,
           updated_by = v_user_id
     where id = p_ledger_id;

    perform set_config('app.allow_ledger_setup_update', 'false', true);

    update public.app_user
       set current_ledger_id = p_ledger_id,
           updated_by = v_user_id
     where id = v_user_id;
end;
$$;


ALTER FUNCTION "public"."complete_ledger_setup"("p_ledger_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."confirm_temporary_memo_file_upload"("p_file_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;
    update public.temporary_memo_file f
    set status = 'uploaded'
    where f.id = p_file_id
      and f.user_id = auth.uid()
      and f.status = 'pending'
      and exists (
          select 1 from storage.objects obj
          where obj.bucket_id = 'temporary-memo-files'
            and obj.name = f.storage_path
      );
    if not found then
        raise exception 'temporary_memo_file_invalid'
            using errcode = '22023', detail = 'temporary_memo_file_invalid';
    end if;
end;
$$;


ALTER FUNCTION "public"."confirm_temporary_memo_file_upload"("p_file_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."confirm_transaction_attachment_upload"("p_ledger_id" "uuid", "p_attachment_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000', detail = 'not_authenticated';
    end if;
    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
    end if;
    -- RPC 可被已登录用户直接调用，数据库自身也必须确认两个文件存在。
    if not exists (
        select 1
        from public.transaction_attachment a
        where a.id = p_attachment_id
          and a.ledger_id = p_ledger_id
          and a.created_by = auth.uid()
          and a.transaction_record_id is null
          and a.status = 'pending'
          and exists (
              select 1 from storage.objects obj
              where obj.bucket_id = 'transaction-attachments'
                and obj.name = a.storage_path
          )
          and exists (
              select 1 from storage.objects obj
              where obj.bucket_id = 'transaction-attachments'
                and obj.name = a.thumbnail_path
          )
    ) then
        raise exception 'attachment_invalid'
            using errcode = '22023', detail = 'attachment_invalid';
    end if;
    update public.transaction_attachment
    set status = 'uploaded'
    where id = p_attachment_id
      and ledger_id = p_ledger_id
      and created_by = auth.uid()
      and transaction_record_id is null
      and status = 'pending';
    if not found then
        raise exception 'attachment_invalid' using errcode = '22023', detail = 'attachment_invalid';
    end if;
end;
$$;


ALTER FUNCTION "public"."confirm_transaction_attachment_upload"("p_ledger_id" "uuid", "p_attachment_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."convert_ledger_amount"("p_amount" numeric, "p_ledger_rate" numeric) RETURNS numeric
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case when p_amount is null or p_ledger_rate is null
           then null else round(p_amount * p_ledger_rate, 2) end;
$$;


ALTER FUNCTION "public"."convert_ledger_amount"("p_amount" numeric, "p_ledger_rate" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_account_with_holders"("p_ledger_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_initial_balance" numeric, "p_holder_user_ids" "uuid"[] DEFAULT '{}'::"uuid"[], "p_placeholder_id" "uuid" DEFAULT NULL::"uuid", "p_website_url" "text" DEFAULT NULL::"text", "p_icon_url" "text" DEFAULT NULL::"text", "p_card_last_digits" "text"[] DEFAULT '{}'::"text"[]) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid;
    v_account_id uuid;
    v_holder_user_ids uuid[];
    v_active_holder_user_ids uuid[];
begin
    v_user_id = auth.uid();

    perform public.lock_account_holder_placeholders(p_ledger_id, null, p_placeholder_id);

    select coalesce(array_agg(distinct holder_user_id), '{}'::uuid[])
    into v_holder_user_ids
    from unnest(coalesce(p_holder_user_ids, '{}'::uuid[])) as holder_user_ids(holder_user_id);

    if cardinality(v_holder_user_ids) > 1 then
        raise exception 'account can have at most one holder';
    end if;

    if p_placeholder_id is not null and cardinality(v_holder_user_ids) > 0 then
        raise exception 'account_holder_identity_invalid' using errcode = '22023', detail = 'account_holder_identity_invalid';
    end if;

    if cardinality(v_holder_user_ids) > 0 then
        with locked_active_holders as (
            select lm.user_id
            from public.ledger_member lm
            join public.app_user au
              on au.id = lm.user_id
            where lm.ledger_id = p_ledger_id
              and lm.user_id = any(v_holder_user_ids)
              and lm.status = 'active'
              and au.status = 'active'
            for update of lm
        )
        select coalesce(array_agg(user_id), '{}'::uuid[])
        into v_active_holder_user_ids
        from locked_active_holders;

        if cardinality(v_active_holder_user_ids) <> cardinality(v_holder_user_ids) then
            raise exception 'account holders must be active ledger members';
        end if;
    end if;

    insert into public.account (
        ledger_id,
        name,
        type,
        currency,
        website_url,
        icon_url,
        card_last_digits,
        initial_balance,
        sort_order,
        created_by,
        updated_by
    )
    values (
        p_ledger_id,
        p_name,
        p_type,
        p_currency,
        nullif(p_website_url, ''),
        nullif(p_icon_url, ''),
        coalesce(p_card_last_digits, '{}'::text[]),
        p_initial_balance,
        0,
        v_user_id,
        v_user_id
    )
    returning id into v_account_id;

    if cardinality(v_holder_user_ids) > 0 then
        insert into public.account_holder (
            ledger_id,
            account_id,
            user_id,
            role,
            created_by,
            updated_by
        )
        select
            p_ledger_id,
            v_account_id,
            holder_user_id,
            'owner',
            v_user_id,
            v_user_id
        from unnest(v_holder_user_ids) as holder_user_ids(holder_user_id);
    end if;

    if p_placeholder_id is not null then
        insert into public.account_holder (ledger_id, account_id, placeholder_id, role, created_by, updated_by)
        values (p_ledger_id, v_account_id, p_placeholder_id, 'owner', v_user_id, v_user_id);
    end if;

    perform public.record_account_initial_balance(v_account_id);

    return v_account_id;
end;
$$;


ALTER FUNCTION "public"."create_account_with_holders"("p_ledger_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_initial_balance" numeric, "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_signed_delta" numeric, "p_transaction_at" timestamp with time zone, "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_archived boolean;
    v_record_id uuid;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode='28000', detail='not_authenticated';
    end if;
    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode='42501', detail='ledger_forbidden';
    end if;
    if p_signed_delta is null or p_signed_delta::text in ('NaN','Infinity','-Infinity')
       or p_signed_delta = 0 or abs(p_signed_delta) >= 1000000000000
       or p_signed_delta <> round(p_signed_delta,2) then
        raise exception 'amount_invalid' using errcode='22023', detail='amount_invalid';
    end if;
    if p_transaction_at is null or not isfinite(p_transaction_at) then
        raise exception 'transaction_at_invalid' using errcode='22023', detail='transaction_at_invalid';
    end if;
    if length(p_note) > 2000 then
        raise exception 'note_too_long' using errcode='22023', detail='note_too_long';
    end if;
    select is_archived into v_archived from public.account
    where id=p_account_id and ledger_id=p_ledger_id for update;
    if not found then
        raise exception 'account_invalid' using errcode='22023', detail='account_invalid';
    end if;
    if v_archived then
        raise exception 'balance_adjustment_account_archived' using errcode='22023', detail='balance_adjustment_account_archived';
    end if;
    insert into public.transaction_record(ledger_id,type,transaction_at,note,created_by,updated_by)
    values(p_ledger_id,'balance_adjustment',p_transaction_at,nullif(btrim(p_note),''),v_user_id,v_user_id)
    returning id into v_record_id;
    insert into public.transaction_item(ledger_id,transaction_record_id,account_id,amount,balance_delta,created_by,updated_by)
    values(p_ledger_id,v_record_id,p_account_id,abs(p_signed_delta),p_signed_delta,v_user_id,v_user_id);
    perform public.apply_account_balance_delta(p_ledger_id,p_account_id,p_signed_delta,v_user_id);
    return v_record_id;
end;
$$;


ALTER FUNCTION "public"."create_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_signed_delta" numeric, "p_transaction_at" timestamp with time zone, "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_ledger_invite_v2"("p_ledger_id" "uuid", "p_role" "text" DEFAULT 'member'::"text", "p_placeholder_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("invite_id" "uuid", "token" "text", "ledger_name" "text", "invite_role" "text", "placeholder_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
#variable_conflict use_column
declare
    v_user_id uuid := auth.uid();
    v_invite_id uuid;
    v_token text;
    v_role text := lower(btrim(coalesce(p_role, 'member')));
    v_placeholder public.ledger_placeholder_member;
    v_constraint text;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null then
        raise exception 'ledger_required'
            using errcode = '22023', detail = 'ledger_required';
    end if;

    if v_role not in ('admin', 'member', 'viewer') then
        raise exception 'invite_role_invalid'
            using errcode = '22023', detail = 'invite_role_invalid';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    -- 不再生成匿名邀请；放在权限校验之后，避免向无权限者暴露参数要求。
    if p_placeholder_id is null then
        raise exception 'placeholder_required'
            using errcode = '22023', detail = 'placeholder_required';
    end if;

    -- 不复用 lock_ledger_placeholder_management：它对归档账本返回 permission_denied，
    -- 这里保持归档账本返回 ledger_not_found。
    perform 1
    from public.ledger l
    where l.id = p_ledger_id
      and l.is_archived = false
    for update;

    if not found then
        raise exception 'ledger_not_found'
            using errcode = 'P0002', detail = 'ledger_not_found';
    end if;

    -- 取得账本锁后复核权限，避免使用锁前的角色快照。
    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    select *
      into v_placeholder
      from public.ledger_placeholder_member p
     where p.id = p_placeholder_id
       and p.ledger_id = p_ledger_id
     for update;

    if v_placeholder.id is null then
        raise exception 'placeholder_not_found'
            using errcode = '22023', detail = 'placeholder_not_found';
    end if;

    if v_placeholder.claimed_by is not null then
        raise exception 'placeholder_already_claimed'
            using errcode = '23514', detail = 'placeholder_already_claimed';
    end if;

    if exists (
        select 1
        from public.ledger_invite li
        where li.placeholder_id = p_placeholder_id
          and li.accepted_at is null
          and li.revoked_at is null
    ) then
        raise exception 'placeholder_invite_pending'
            using errcode = '23505', detail = 'placeholder_invite_pending';
    end if;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    begin
        insert into public.ledger_invite (
            ledger_id,
            inviter_user_id,
            token_hash,
            invite_token,
            role,
            placeholder_id,
            created_by
        ) values (
            p_ledger_id,
            v_user_id,
            encode(extensions.digest(v_token, 'sha256'), 'hex'),
            v_token,
            v_role,
            p_placeholder_id,
            v_user_id
        )
        returning id into v_invite_id;
    exception when unique_violation then
        -- 部分唯一索引是并发兜底；只转换该索引，其余唯一冲突原样抛出。
        get stacked diagnostics v_constraint = constraint_name;
        if v_constraint = 'ledger_invite_one_pending_placeholder' then
            raise exception 'placeholder_invite_pending'
                using errcode = '23505', detail = 'placeholder_invite_pending';
        end if;
        raise;
    end;

    return query
    select v_invite_id, v_token, l.name, v_role, p_placeholder_id
    from public.ledger l
    where l.id = p_ledger_id;
end;
$$;


ALTER FUNCTION "public"."create_ledger_invite_v2"("p_ledger_id" "uuid", "p_role" "text", "p_placeholder_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_ledger_placeholder_member"("p_ledger_id" "uuid", "p_display_name" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_id uuid;
    v_name text;
    v_constraint text;
begin
    perform public.lock_ledger_placeholder_management(p_ledger_id);
    v_name := public.normalize_ledger_placeholder_name(p_display_name);
    if public.ledger_active_member_display_name_exists(p_ledger_id, v_name) then
        raise exception 'placeholder_name_member_conflict'
            using errcode = '23505', detail = 'placeholder_name_member_conflict';
    end if;
    insert into public.ledger_placeholder_member(ledger_id, display_name, created_by)
    values (p_ledger_id, v_name, auth.uid())
    returning id into v_id;
    return v_id;
exception when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'ledger_placeholder_member_unclaimed_name_unique' then
        raise exception 'placeholder_name_conflict'
            using errcode = '23505', detail = 'placeholder_name_conflict';
    end if;
    raise;
end;
$$;


ALTER FUNCTION "public"."create_ledger_placeholder_member"("p_ledger_id" "uuid", "p_display_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setup_draft_max_bytes"() RETURNS integer
    LANGUAGE "sql" IMMUTABLE PARALLEL SAFE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select 65536;
$$;


ALTER FUNCTION "public"."ledger_setup_draft_max_bytes"() OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "base_currency" "text" DEFAULT 'JPY'::"text" NOT NULL,
    "owner_user_id" "uuid" NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "transaction_item_special_status_enabled" boolean DEFAULT false NOT NULL,
    "setup_status" "text" DEFAULT 'completed'::"text" NOT NULL,
    "setup_step" smallint,
    "setup_draft" "jsonb",
    "multi_account_payment_enabled" boolean DEFAULT false NOT NULL,
    "living_region" "text",
    CONSTRAINT "ledger_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "ledger_base_currency_check" CHECK (("base_currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "ledger_living_region_check" CHECK (("living_region" = ANY (ARRAY['jp'::"text", 'cn'::"text"]))),
    CONSTRAINT "ledger_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "ledger_setup_state_check" CHECK (((("setup_status" = 'completed'::"text") AND ("setup_step" IS NULL) AND ("setup_draft" IS NULL)) OR (("setup_status" = 'in_progress'::"text") AND (("setup_step" >= 1) AND ("setup_step" <= 5)) AND ("setup_draft" IS NOT NULL) AND ("jsonb_typeof"("setup_draft") = 'object'::"text") AND ("octet_length"(("setup_draft")::"text") <= "public"."ledger_setup_draft_max_bytes"())))),
    CONSTRAINT "ledger_setup_status_check" CHECK (("setup_status" = ANY (ARRAY['in_progress'::"text", 'completed'::"text"])))
);


ALTER TABLE "public"."ledger" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_ledger_with_owner"("p_name" "text", "p_base_currency" "text" DEFAULT 'JPY'::"text") RETURNS "public"."ledger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid;
    v_ledger public.ledger;
begin
    v_user_id = auth.uid();

    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if not exists (
        select 1
        from public.app_user au
        where au.id = v_user_id
          and au.status = 'active'
    ) then
        raise exception 'user_inactive'
            using errcode = '42501', detail = 'user_inactive';
    end if;

    insert into public.ledger (
        name,
        base_currency,
        owner_user_id,
        created_by,
        updated_by
    )
    values (
        p_name,
        p_base_currency,
        v_user_id,
        v_user_id,
        v_user_id
    )
    returning * into v_ledger;

    perform public.bootstrap_ledger_owner_member(v_ledger.id, v_user_id);

    perform public.initialize_ledger_default_data(v_ledger.id, v_user_id);

    -- 系统分类必须在 bootstrap_ledger_owner_member 之后建立，
    -- 否则分类管理权限触发器会拒绝尚未完成成员初始化的账本。
    perform public.initialize_ledger_system_categories(v_ledger.id, v_user_id);

    update public.app_user
    set
        current_ledger_id = v_ledger.id,
        updated_by = v_user_id
    where id = v_user_id;

    return v_ledger;
end;
$$;


ALTER FUNCTION "public"."create_ledger_with_owner"("p_name" "text", "p_base_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_ledger_with_owner_settings"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") RETURNS "public"."ledger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid;
    v_ledger public.ledger;
    v_account_id uuid;
begin
    v_user_id = auth.uid();

    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    perform public.validate_ledger_basic_info(
        p_name,
        p_base_currency,
        p_display_name,
        p_display_color
    );

    v_ledger = public.create_ledger_with_owner(
        btrim(p_name),
        upper(btrim(p_base_currency))
    );

    perform public.upsert_ledger_member_display_setting(
        v_ledger.id,
        v_user_id,
        p_display_name,
        p_display_color
    );

    insert into public.account (
        ledger_id,
        name,
        type,
        currency,
        initial_balance,
        sort_order,
        created_by,
        updated_by
    ) values (
        v_ledger.id,
        '现金',
        'cash',
        upper(btrim(p_base_currency)),
        0,
        0,
        v_user_id,
        v_user_id
    )
    returning id into v_account_id;

    insert into public.account_holder (
        ledger_id,
        account_id,
        user_id,
        role,
        created_by,
        updated_by
    ) values (
        v_ledger.id,
        v_account_id,
        v_user_id,
        'owner',
        v_user_id,
        v_user_id
    );

    return v_ledger;
end;
$$;


ALTER FUNCTION "public"."create_ledger_with_owner_settings"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_merchant_tag"("p_ledger_id" "uuid", "p_name" "text", "p_icon" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_tag_id uuid;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id)
       or not exists (
           select 1
           from public.ledger l
           where l.id = p_ledger_id and l.is_archived = false
       ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    perform pg_advisory_xact_lock(hashtext(p_ledger_id::text));

    insert into public.merchant_tags (
        ledger_id, name, icon, sort_order, created_by
    )
    select
        p_ledger_id,
        p_name,
        p_icon,
        coalesce(max(mt.sort_order), -1) + 1,
        v_user_id
    from public.merchant_tags mt
    where mt.ledger_id = p_ledger_id
      and mt.is_archived = false
    returning id into v_tag_id;

    return v_tag_id;
end;
$$;


ALTER FUNCTION "public"."create_merchant_tag"("p_ledger_id" "uuid", "p_name" "text", "p_icon" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."create_merchant_tag"("p_ledger_id" "uuid", "p_name" "text", "p_icon" "text") IS '按账本获取事务级 advisory lock，并原子分配下一个 sort_order 后创建商家标签。';



CREATE OR REPLACE FUNCTION "public"."create_merchant_with_tags"("p_ledger_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[] DEFAULT '{}'::"text"[], "p_preferred_alias" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_merchant_id uuid;
    v_tag_count integer := coalesce(cardinality(p_tag_ids), 0);
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if v_tag_count > 100
       or exists (
           select 1
           from unnest(coalesce(p_tag_ids, '{}'::uuid[])) submitted(tag_id)
           where submitted.tag_id is null
       )
       or (
           select count(distinct submitted.tag_id)
           from unnest(coalesce(p_tag_ids, '{}'::uuid[])) submitted(tag_id)
       ) <> v_tag_count
       or (
           select count(*)
           from public.merchant_tags mt
           where mt.ledger_id = p_ledger_id
             and mt.is_archived = false
             and mt.id = any(coalesce(p_tag_ids, '{}'::uuid[]))
       ) <> v_tag_count then
        raise exception 'merchant_tags_invalid'
            using errcode = '22023', detail = 'merchant_tags_invalid';
    end if;

    insert into public.merchant (
        ledger_id, name, website_url, icon_url, note, sort_order, created_by, updated_by
    ) values (
        p_ledger_id, p_name, p_website_url, p_icon_url, p_note, 0, v_user_id, v_user_id
    )
    returning id into v_merchant_id;

    insert into public.merchant_tag_links (merchant_id, tag_id)
    select v_merchant_id, submitted.tag_id
    from unnest(coalesce(p_tag_ids, '{}'::uuid[])) submitted(tag_id);

    if p_added_aliases is null
       or cardinality(p_added_aliases) > 0
       or p_preferred_alias is not null then
        perform public.update_merchant_with_tags(
            p_ledger_id => p_ledger_id,
            p_merchant_id => v_merchant_id,
            p_name => p_name,
            p_website_url => p_website_url,
            p_icon_url => p_icon_url,
            p_note => p_note,
            p_tag_ids => coalesce(p_tag_ids, '{}'::uuid[]),
            p_added_aliases => p_added_aliases,
            p_archived_alias_ids => '{}'::uuid[],
            p_preferred_alias => p_preferred_alias
        );
    end if;

    return v_merchant_id;
end;
$$;


ALTER FUNCTION "public"."create_merchant_with_tags"("p_ledger_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_preferred_alias" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_recurring_entry_transaction"("p_recurring_entry_id" "uuid", "p_due_date" "date", "p_transaction_at" timestamp with time zone, "p_payload" "jsonb") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_entry public.recurring_entry%rowtype;
    v_record_id uuid;
begin
    select * into v_entry
    from public.recurring_entry
    where id = p_recurring_entry_id
    for update;

    if not found or v_entry.due_action <> 'auto' or not v_entry.enabled then
        return null;
    end if;

    insert into public.recurring_entry_occurrence (recurring_entry_id, due_date, status, auto)
    values (p_recurring_entry_id, p_due_date, 'recorded', true)
    on conflict do nothing;
    if not found then
        return null;
    end if;

    -- 只在本事务内把当前用户切换为规则创建人，auth.uid() 与创建人自己调用时相同。
    perform set_config(
        'request.jwt.claims',
        jsonb_build_object('sub', v_entry.created_by, 'role', 'authenticated')::text,
        true
    );
    perform set_config('request.jwt.claim.sub', v_entry.created_by::text, true);

    if p_payload ->> 'type' = 'transfer' then
        v_record_id := public.create_transfer_transaction(
            v_entry.ledger_id,
            p_transaction_at,
            (p_payload ->> 'amount')::numeric,
            (p_payload ->> 'fromAccountId')::uuid,
            (p_payload ->> 'toAccountId')::uuid,
            p_payload ->> 'note',
            (p_payload ->> 'toAmount')::numeric,
            (p_payload ->> 'feeAmount')::numeric
        );
    else
        v_record_id := public.create_transaction(
            v_entry.ledger_id,
            p_payload ->> 'type',
            p_transaction_at,
            p_payload -> 'items',
            p_payload -> 'payments',
            (p_payload ->> 'merchantId')::uuid,
            p_payload ->> 'note'
        );
    end if;

    update public.recurring_entry_occurrence
    set transaction_record_id = v_record_id
    where recurring_entry_id = p_recurring_entry_id
      and due_date = p_due_date;

    return v_record_id;
end;
$$;


ALTER FUNCTION "public"."create_recurring_entry_transaction"("p_recurring_entry_id" "uuid", "p_due_date" "date", "p_transaction_at" timestamp with time zone, "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid" DEFAULT NULL::"uuid", "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_requires_link_lock boolean := false;
begin
    if v_user_id is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    if jsonb_typeof(p_items) = 'array' then
        select exists (
            select 1
            from jsonb_array_elements(p_items) item
            where nullif(item ->> 'reimbursementItemId', '') is not null
               or nullif(item ->> 'refundedItemId', '') is not null
               or nullif(item ->> 'specialStatus', '') is not null
        )
        into v_requires_link_lock;
    end if;

    if v_requires_link_lock then
        perform 1
        from public.ledger l
        where l.id = p_ledger_id
        for update;
    end if;

    return public.create_transaction_locked_impl(
        p_ledger_id,
        p_type,
        p_transaction_at,
        p_items,
        p_payments,
        p_merchant_id,
        p_note
    );
end;
$$;


ALTER FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_record_id uuid;
begin
    v_record_id := public.create_transaction(
        p_ledger_id, p_type, p_transaction_at, p_items,
        p_payments, p_merchant_id, p_note
    );
    if p_attachment_ids is not null then
        perform public.sync_transaction_attachments(p_ledger_id, v_record_id, p_attachment_ids);
    end if;
    return v_record_id;
end;
$$;


ALTER FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) OWNER TO "postgres";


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


ALTER FUNCTION "public"."create_transaction_locked_impl"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text" DEFAULT NULL::"text", "p_to_amount" numeric DEFAULT NULL::numeric, "p_fee_amount" numeric DEFAULT NULL::numeric) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_transaction_record_id uuid;
    v_user_id uuid := auth.uid();
    v_from_account public.account;
    v_to_account public.account;
    v_effective_to_amount numeric;
    v_locked_account public.account;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    if p_transaction_at is null then
        raise exception 'transaction_at_invalid' using errcode = '22023';
    end if;

    if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
        raise exception 'amount_invalid' using errcode = '22023';
    end if;

    if p_from_account_id = p_to_account_id then
        raise exception 'transfer_account_invalid' using errcode = '22023';
    end if;

    for v_locked_account in
        select *
        from public.account a
        where a.id in (p_from_account_id, p_to_account_id)
          and a.ledger_id = p_ledger_id
          and a.is_archived = false
        order by a.id
        for update
    loop
        if v_locked_account.id = p_from_account_id then
            v_from_account := v_locked_account;
        elsif v_locked_account.id = p_to_account_id then
            v_to_account := v_locked_account;
        end if;
    end loop;

    if v_from_account.id is null then
        raise exception 'from_account_invalid' using errcode = '22023';
    end if;

    if v_to_account.id is null then
        raise exception 'to_account_invalid' using errcode = '22023';
    end if;

    v_effective_to_amount := coalesce(
        p_to_amount,
        case when v_from_account.currency = v_to_account.currency then p_amount end
    );
    if not public.is_valid_transfer_amount(p_amount)
        or not public.is_valid_transfer_amount(v_effective_to_amount)
        or (v_from_account.currency = v_to_account.currency
            and p_amount <> v_effective_to_amount) then
        raise exception 'amount_invalid' using errcode = '22023', detail = 'amount_invalid';
    end if;

    if p_fee_amount is not null and (
        not public.is_valid_transfer_amount(p_fee_amount)
        or p_fee_amount <> round(p_fee_amount, public.transaction_currency_decimal_places(v_from_account.currency))
    ) then
        raise exception 'transfer_fee_amount_invalid' using errcode='22023', detail='transfer_fee_amount_invalid';
    end if;

    insert into public.transaction_record (
        ledger_id,
        type,
        status,
        transaction_at,
        merchant_id,
        title,
        note,
        created_by,
        updated_by
    ) values (
        p_ledger_id,
        'transfer',
        'active',
        p_transaction_at,
        null,
        null,
        p_note,
        v_user_id,
        v_user_id
    ) returning id into v_transaction_record_id;

    insert into public.transaction_item (
        ledger_id,
        transaction_record_id,
        account_id,
        category_id,
        amount,
        discount_amount,
        balance_delta,
        note,
        sort_order,
        created_by,
        updated_by
    ) values
    (
        p_ledger_id,
        v_transaction_record_id,
        p_from_account_id,
        null,
        p_amount,
        0,
        -p_amount,
        null,
        0,
        v_user_id,
        v_user_id
    ),
    (
        p_ledger_id,
        v_transaction_record_id,
        p_to_account_id,
        null,
        v_effective_to_amount,
        0,
        v_effective_to_amount,
        null,
        1,
        v_user_id,
        v_user_id
    );

    if p_fee_amount is not null then
        insert into public.transaction_item
          (ledger_id,transaction_record_id,account_id,category_id,amount,discount_amount,balance_delta,note,sort_order,created_by,updated_by)
        values (p_ledger_id,v_transaction_record_id,p_from_account_id,
          public.get_or_create_transfer_fee_category(p_ledger_id,v_user_id),
          p_fee_amount,0,-p_fee_amount,null,2,v_user_id,v_user_id);
    end if;

    perform public.apply_account_balance_delta(p_ledger_id, p_from_account_id, -(p_amount + coalesce(p_fee_amount,0)), v_user_id);
    perform public.apply_account_balance_delta(p_ledger_id, p_to_account_id, v_effective_to_amount, v_user_id);

    return v_transaction_record_id;
end;
$$;


ALTER FUNCTION "public"."create_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_app_user_is_active"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.app_user au
        where au.id = auth.uid()
          and au.status = 'active'
    );
$$;


ALTER FUNCTION "public"."current_app_user_is_active"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_client_request_id"() RETURNS "uuid"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_value text := nullif(
        btrim(coalesce(
            nullif(current_setting('request.headers', true), '')::json ->> 'x-client-request-id',
            ''
        )),
        ''
    );
begin
    if v_value is null then
        return null;
    end if;
    return v_value::uuid;
exception
    when invalid_text_representation then
        raise exception using errcode = '22023', message = 'client_request_id_invalid';
end;
$$;


ALTER FUNCTION "public"."current_client_request_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_active_ledger_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select lm.ledger_id
    from public.ledger_member lm
    join public.app_user au on au.id = lm.user_id
    where lm.user_id = (select auth.uid())
      and lm.status = 'active'
      and au.status = 'active';
$$;


ALTER FUNCTION "public"."current_user_active_ledger_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_can_manage_ledger"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select public.current_user_has_ledger_role(
        p_ledger_id,
        array['owner', 'admin']::text[]
    )
    and public.ledger_setup_is_completed(p_ledger_id);
$$;


ALTER FUNCTION "public"."current_user_can_manage_ledger"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_can_manage_member_display_setting"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = auth.uid()
          and lm.role in ('owner', 'admin')
          and lm.status = 'active'
          and au.status = 'active'
    );
$$;


ALTER FUNCTION "public"."current_user_can_manage_member_display_setting"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_can_mutate_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        join public.transaction_record tr
          on tr.ledger_id = lm.ledger_id
         and tr.id = p_transaction_record_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = auth.uid()
          and lm.status = 'active'
          and au.status = 'active'
          and tr.status = 'active'
          and (
              lm.role in ('owner', 'admin')
              or (lm.role = 'member' and tr.created_by = auth.uid())
          )
    );
$$;


ALTER FUNCTION "public"."current_user_can_mutate_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_can_write_ledger"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select public.current_user_has_ledger_role(
        p_ledger_id,
        array['owner', 'admin', 'member']::text[]
    )
    and public.ledger_setup_is_completed(p_ledger_id);
$$;


ALTER FUNCTION "public"."current_user_can_write_ledger"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_has_ledger_role"("p_ledger_id" "uuid", "p_roles" "text"[]) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = auth.uid()
          and lm.status = 'active'
          and lm.role = any(p_roles)
          and au.status = 'active'
    );
$$;


ALTER FUNCTION "public"."current_user_has_ledger_role"("p_ledger_id" "uuid", "p_roles" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."current_user_is_active_ledger_member"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = auth.uid()
          and lm.status = 'active'
          and au.status = 'active'
    );
$$;


ALTER FUNCTION "public"."current_user_is_active_ledger_member"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_expired_import_jobs"("p_limit" integer) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_count integer;
begin
    with expired as (
        select job_row.id
        from public.import_job job_row
        where (job_row.status <> 'running' and job_row.created_at < now() - interval '30 days')
           or (job_row.status = 'preparing' and job_row.created_at < now() - interval '1 day')
        order by job_row.created_at
        limit p_limit
    )
    delete from public.import_job job_row
    using expired
    where job_row.id = expired.id;
    get diagnostics v_count = row_count;
    return v_count;
end;
$$;


ALTER FUNCTION "public"."delete_expired_import_jobs"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_ledger"("p_ledger_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_ledger public.ledger;
begin
    if v_user_id is null then
        raise exception 'auth_required' using errcode = '42501', detail = 'auth_required';
    end if;
    select * into v_ledger from public.ledger where id = p_ledger_id for update;
    -- 非 active 成员与不存在同样处理，不暴露账本是否存在。
    if not found
       or not public.current_user_has_ledger_role(p_ledger_id, array['owner', 'admin', 'member', 'viewer']::text[]) then
        raise exception 'ledger_invalid' using errcode = 'P0002', detail = 'ledger_invalid';
    end if;
    if v_ledger.owner_user_id <> v_user_id
       or not public.current_user_has_ledger_role(p_ledger_id, array['owner']::text[]) then
        raise exception 'ledger_delete_forbidden' using errcode = '42501', detail = 'ledger_delete_forbidden';
    end if;
    if v_ledger.setup_status <> 'completed' then
        raise exception 'ledger_delete_not_completed' using errcode = '55000', detail = 'ledger_delete_not_completed';
    end if;

    insert into public.ledger_deletion_context values (pg_current_xact_id(), p_ledger_id, v_user_id);
    update public.app_user u set current_ledger_id = (
        select lm.ledger_id from public.ledger_member lm
        join public.ledger l on l.id = lm.ledger_id
        where lm.user_id = u.id and lm.status = 'active'
          and l.id <> p_ledger_id and not l.is_archived and l.setup_status = 'completed'
        order by lm.joined_at desc nulls last, lm.created_at desc, lm.ledger_id asc
        limit 1
    ) where u.current_ledger_id = p_ledger_id;

    -- 先删除关联，避免冻结校验；关联状态重算在本次 DELETE 内精确跳过。
    delete from public.transaction_item_refund_link where ledger_id = p_ledger_id;
    delete from public.transaction_item_reimbursement_link where ledger_id = p_ledger_id;
    delete from public.transaction_payment where ledger_id = p_ledger_id;
    delete from public.transaction_item where ledger_id = p_ledger_id;
    delete from public.transaction_record where ledger_id = p_ledger_id;
    delete from public.budget where ledger_id = p_ledger_id;
    delete from public.account_holder where ledger_id = p_ledger_id;
    delete from public.account_name_scope where account_id in (select id from public.account where ledger_id = p_ledger_id);
    delete from public.account where ledger_id = p_ledger_id;
    delete from public.merchant_alias where merchant_id in (select id from public.merchant where ledger_id = p_ledger_id);
    delete from public.merchant_tag_links where merchant_id in (select id from public.merchant where ledger_id = p_ledger_id)
       or tag_id in (select id from public.merchant_tags where ledger_id = p_ledger_id);
    delete from public.merchant where ledger_id = p_ledger_id;
    delete from public.merchant_tags where ledger_id = p_ledger_id;
    delete from public.category where ledger_id = p_ledger_id and parent_id is not null;
    delete from public.category where ledger_id = p_ledger_id;
    delete from public.ledger_invite where ledger_id = p_ledger_id;
    delete from public.ledger_placeholder_member where ledger_id = p_ledger_id;
    delete from public.ledger_member_display_setting where ledger_id = p_ledger_id;
    delete from public.ledger_member where ledger_id = p_ledger_id;
    delete from public.ledger where id = p_ledger_id;
    delete from public.ledger_deletion_context where transaction_id = pg_current_xact_id();
end;
$$;


ALTER FUNCTION "public"."delete_ledger"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_ledger_activity_on_ledger_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    delete from public.ledger_activity where ledger_id = old.id;
    delete from public.transaction_record_activity_state where ledger_id = old.id;
    delete from public.ledger_entity_activity_state where ledger_id = old.id;
    return old;
end;
$$;


ALTER FUNCTION "public"."delete_ledger_activity_on_ledger_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_placeholder public.ledger_placeholder_member;
begin
    perform public.lock_ledger_placeholder_management(p_ledger_id);
    select * into v_placeholder from public.ledger_placeholder_member
    where id = p_placeholder_id and ledger_id = p_ledger_id for update;
    if not found then
        raise exception 'placeholder_not_found' using errcode = '22023', detail = 'placeholder_not_found';
    end if;
    if v_placeholder.claimed_by is not null then
        raise exception 'placeholder_already_claimed' using errcode = '23514', detail = 'placeholder_already_claimed';
    end if;
    if exists (select 1 from public.account_holder where placeholder_id = p_placeholder_id) then
        raise exception 'placeholder_in_use' using errcode = '23503', detail = 'placeholder_in_use';
    end if;
    perform 1 from public.ledger_invite where placeholder_id = p_placeholder_id order by id for update;
    update public.ledger_invite set revoked_at = now(), revoked_by = auth.uid(), invite_token = null
    where placeholder_id = p_placeholder_id and accepted_at is null and revoked_at is null;
    update public.ledger_invite set placeholder_id = null
    where placeholder_id = p_placeholder_id and revoked_at is not null;
    -- 异常历史引用也不能被清除或吞掉，整次删除回滚为稳定业务错误。
    delete from public.ledger_placeholder_member where id = p_placeholder_id;
exception when foreign_key_violation then
    raise exception 'placeholder_in_use' using errcode = '23503', detail = 'placeholder_in_use';
end;
$$;


ALTER FUNCTION "public"."delete_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_transaction_attachment_draft"("p_ledger_id" "uuid", "p_attachment_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000', detail = 'not_authenticated';
    end if;
    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
    end if;
    delete from public.transaction_attachment
    where id = p_attachment_id
      and ledger_id = p_ledger_id
      and created_by = auth.uid()
      and transaction_record_id is null;
    if not found then
        raise exception 'attachment_invalid' using errcode = '22023', detail = 'attachment_invalid';
    end if;
end;
$$;


ALTER FUNCTION "public"."delete_transaction_attachment_draft"("p_ledger_id" "uuid", "p_attachment_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_ledger_management_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_row jsonb;
    v_ledger_id uuid;
    v_ledger_field text := coalesce(nullif(tg_argv[0], ''), 'ledger_id');
begin
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    if tg_table_name = 'account'
       and tg_op = 'UPDATE'
       and current_setting('app.allow_account_balance_update', true) = 'true' then
        return new;
    end if;

    if tg_table_name = 'ledger'
       and tg_op = 'UPDATE'
       and current_setting('app.allow_ledger_setup_update', true) = 'true' then
        return new;
    end if;

    -- 认领迁移：旧占位引用改为当前用户，且除身份列与更新审计列外不变；
    -- 必须已有该用户接受的同账本绑定邀请、占位尚未标记认领、用户为 active 成员。
    -- 外层单独判断表名，避免其他表的 NEW/OLD 解析 account_holder 专有列。
    if tg_table_name = 'account_holder' and tg_op = 'UPDATE' then
        if old.placeholder_id is not null
           and new.placeholder_id is null
           and new.user_id = auth.uid()
           and new.updated_by = auth.uid()
           and (to_jsonb(new) - array['user_id', 'placeholder_id', 'updated_by', 'updated_at'])
               = (to_jsonb(old) - array['user_id', 'placeholder_id', 'updated_by', 'updated_at'])
           and exists (
               select 1
               from public.ledger_invite li
               where li.ledger_id = old.ledger_id
                 and li.placeholder_id = old.placeholder_id
                 and li.accepted_by = auth.uid()
                 and li.accepted_at is not null
           )
           and exists (
               select 1
               from public.ledger_placeholder_member p
               where p.id = old.placeholder_id
                 and p.ledger_id = old.ledger_id
                 and p.claimed_by is null
           )
           and exists (
               select 1
               from public.ledger_member lm
               join public.app_user au on au.id = lm.user_id
               where lm.ledger_id = old.ledger_id
                 and lm.user_id = auth.uid()
                 and lm.status = 'active'
                 and au.status = 'active'
           ) then
            return new;
        end if;
    end if;

    v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
    v_ledger_id := nullif(v_row ->> v_ledger_field, '')::uuid;

    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(v_ledger_id) then
        return old;
    end if;

    if tg_op = 'INSERT'
       and tg_table_name in ('account', 'account_holder', 'category', 'merchant', 'merchant_tags')
       and public.ledger_setup_completion_allows_insert(v_ledger_id) then
        return new;
    end if;

    -- 仅放弃创建 RPC 在锁定与校验后打开；不改变 RLS 或一般管理权限。
    if tg_table_name = 'ledger' and tg_op = 'DELETE'
       and public.ledger_setup_abandonment_allows_delete(v_ledger_id) then
        return old;
    end if;

    if v_ledger_id is null or not public.current_user_can_manage_ledger(v_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."enforce_ledger_management_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_ledger_member_management_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_ledger_id uuid;
begin
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    v_ledger_id := case when tg_op = 'INSERT' then new.ledger_id else old.ledger_id end;

    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(v_ledger_id) then
        return old;
    end if;

    if tg_op = 'INSERT'
       and current_setting('app.allow_ledger_owner_bootstrap', true) = 'true'
       and new.user_id = auth.uid()
       and new.role = 'owner'
       and new.status = 'active'
       and new.invited_by = auth.uid()
       and new.invited_at is not null
       and new.joined_at is not null
       and new.removed_by is null
       and new.removed_at is null
       and new.created_by = auth.uid()
       and new.updated_by = auth.uid()
       and exists (
           select 1
           from public.ledger l
           where l.id = new.ledger_id
             and l.owner_user_id = auth.uid()
             and not exists (
                 select 1
                 from public.ledger_member existing_member
                 where existing_member.ledger_id = l.id
             )
       ) then
        return new;
    end if;

    if tg_op = 'INSERT'
       and current_setting('app.allow_ledger_invite_accept', true) = 'true'
       and new.user_id = auth.uid()
       and new.status = 'active'
       and new.role in ('admin', 'member', 'viewer')
       and new.invited_by is not null then
        return new;
    end if;

    if tg_op = 'UPDATE'
       and current_setting('app.allow_ledger_invite_accept', true) = 'true'
       and old.user_id = auth.uid()
       and new.user_id = old.user_id
       and new.ledger_id = old.ledger_id
       and new.status = 'active'
       and new.role in ('admin', 'member', 'viewer')
       and new.joined_at is not null
       and new.removed_at is null
       and new.removed_by is null
       and new.created_by = old.created_by
       and new.created_at = old.created_at
       and new.invited_by is not distinct from old.invited_by
       and new.updated_by = auth.uid() then
        return new;
    end if;

    if tg_op = 'UPDATE'
       and old.user_id = auth.uid()
       and new.user_id = old.user_id
       and new.ledger_id = old.ledger_id
       and old.status = 'invited'
       and new.status = 'active'
       and new.role = old.role
       and new.joined_at is not null
       and new.removed_at is null
       and new.removed_by is null then
        return new;
    end if;

    -- 仅放弃创建 RPC 在锁定与校验后打开；不改变 RLS 或一般管理权限。
    if tg_op = 'DELETE' and public.ledger_setup_abandonment_allows_delete(v_ledger_id) then
        return old;
    end if;

    if not public.current_user_can_manage_ledger(v_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."enforce_ledger_member_management_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_merchant_alias_management_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_merchant_id uuid;
    v_ledger_id uuid;
begin
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    v_merchant_id := case when tg_op = 'DELETE' then old.merchant_id else new.merchant_id end;

    select m.ledger_id
      into v_ledger_id
      from public.merchant m
     where m.id = v_merchant_id;

    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(v_ledger_id) then
        return old;
    end if;

    if tg_op = 'INSERT' and public.ledger_setup_completion_allows_insert(v_ledger_id) then
        return new;
    end if;

    if v_ledger_id is null or not public.current_user_can_manage_ledger(v_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."enforce_merchant_alias_management_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_merchant_tag_link_management_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_merchant_id uuid;
    v_ledger_id uuid;
begin
    if auth.uid() is null then
        return case when tg_op = 'DELETE' then old else new end;
    end if;

    v_merchant_id := case
        when tg_op = 'DELETE' then old.merchant_id
        else new.merchant_id
    end;

    select m.ledger_id into v_ledger_id
    from public.merchant m
    where m.id = v_merchant_id;

    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(v_ledger_id) then
        return old;
    end if;

    if tg_op = 'INSERT' and public.ledger_setup_completion_allows_insert(v_ledger_id) then
        return new;
    end if;

    if v_ledger_id is null
       or not public.current_user_can_manage_ledger(v_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    return case when tg_op = 'DELETE' then old else new end;
end;
$$;


ALTER FUNCTION "public"."enforce_merchant_tag_link_management_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_transaction_child_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_old_ledger_id uuid;
    v_old_record_id uuid;
    v_new_ledger_id uuid;
    v_new_record_id uuid;
    v_is_link_edit_flow boolean := false;
    v_is_link_derived_touch boolean := false;
    v_remaining_amount numeric;
    v_expected_special_status public.transaction_item_special_status;
    v_special_status_is_derived boolean := false;
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    if tg_table_name = 'transaction_item' and tg_op = 'UPDATE' then
        v_is_link_edit_flow :=
            current_setting('kuranote.income_link_edit_flow', true)
                is not distinct from 'on'
            or current_setting('kuranote.reimbursement_link_flow', true)
                is not distinct from 'on';

        -- special_status 非 NULL 的目标已经处于报销流程。受控关联写入如果需要改变
        -- 结清状态，只接受与当前有效核销合计重新计算结果完全一致的值；NULL -> pending
        -- 仍然属于用户主动开启待报销标记，不在这个权限例外内。
        if v_is_link_edit_flow
           and old.special_status is not null
           and new.special_status is not null then
            v_remaining_amount :=
                public.calculate_transaction_item_remaining_offset_amount(
                    new.ledger_id,
                    new.id
                );

            if v_remaining_amount is not null then
                v_expected_special_status := case
                    when v_remaining_amount > 0
                    then 'pending_reimbursement'::public.transaction_item_special_status
                    else 'reimbursed'::public.transaction_item_special_status
                end;
                v_special_status_is_derived :=
                    new.special_status is not distinct from v_expected_special_status;
            end if;
        end if;

        v_is_link_derived_touch :=
            v_is_link_edit_flow
            and old.id is not distinct from new.id
            and old.ledger_id is not distinct from new.ledger_id
            and old.transaction_record_id is not distinct from new.transaction_record_id
            and old.account_id is not distinct from new.account_id
            and old.category_id is not distinct from new.category_id
            and old.amount is not distinct from new.amount
            and old.discount_amount is not distinct from new.discount_amount
            and old.balance_delta is not distinct from new.balance_delta
            and old.note is not distinct from new.note
            and old.sort_order is not distinct from new.sort_order
            and old.created_by is not distinct from new.created_by
            and old.created_at is not distinct from new.created_at
            and (
                (
                    old.special_status is null
                    and new.special_status is null
                )
                or v_special_status_is_derived
            )
            and (
                new.updated_by is not distinct from old.updated_by
                or new.updated_by is not distinct from auth.uid()
            );

        if v_is_link_derived_touch
           and public.current_user_can_write_ledger(old.ledger_id) then
            return new;
        end if;
    end if;

    if tg_op <> 'INSERT' then
        v_old_ledger_id := old.ledger_id;
        v_old_record_id := old.transaction_record_id;

        if not public.current_user_can_mutate_transaction(
            v_old_ledger_id,
            v_old_record_id
        ) then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
    end if;

    if tg_op <> 'DELETE' then
        v_new_ledger_id := new.ledger_id;
        v_new_record_id := new.transaction_record_id;

        if not public.current_user_can_mutate_transaction(
            v_new_ledger_id,
            v_new_record_id
        ) then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."enforce_transaction_child_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_transaction_record_permission"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    if tg_op = 'INSERT' then
        if not public.current_user_can_write_ledger(new.ledger_id)
           or new.created_by is distinct from auth.uid() then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
        return new;
    end if;

    if tg_op = 'UPDATE' and old.status = 'deleted' then
        if new.status <> 'active'
           or old.created_by is distinct from new.created_by
           or not exists (
               select 1
               from public.ledger_member lm
               join public.app_user au on au.id = lm.user_id
               where lm.ledger_id = old.ledger_id
                 and lm.user_id = auth.uid()
                 and lm.status = 'active'
                 and au.status = 'active'
                 and (
                     lm.role in ('owner', 'admin')
                     or (lm.role = 'member' and old.created_by = auth.uid())
                 )
           ) then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
        return new;
    end if;

    if not public.current_user_can_mutate_transaction(old.ledger_id, old.id) then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'UPDATE' and old.created_by is distinct from new.created_by then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."enforce_transaction_record_permission"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enqueue_transaction_attachment_deletion"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    insert into public.transaction_attachment_storage_deletion(storage_path, thumbnail_path)
    values (old.storage_path, old.thumbnail_path)
    on conflict (storage_path, thumbnail_path) do nothing;
    return old;
end;
$$;


ALTER FUNCTION "public"."enqueue_transaction_attachment_deletion"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_ledger_placeholder_members"("p_ledger_id" "uuid", "p_display_names" "text"[]) RETURNS TABLE("display_name" "text", "placeholder_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
#variable_conflict use_column
declare
    v_names text[];
    v_name text;
    v_id uuid;
    v_constraint text;
begin
    perform public.lock_ledger_placeholder_management(p_ledger_id);
    if p_display_names is null then
        raise exception 'placeholder_name_invalid' using errcode = '22023', detail = 'placeholder_name_invalid';
    end if;
    -- 全部输入先规范化校验，之后才统一写入；排序与唯一索引采用相同的精确比较。
    select array_agg(n.name order by n.name collate "C") into v_names
    from (select distinct public.normalize_ledger_placeholder_name(input.name) collate "C" as name
          from unnest(p_display_names) as input(name)) n;
    if exists (
        select 1
        from unnest(coalesce(v_names, '{}'::text[])) as n(name)
        where public.ledger_active_member_display_name_exists(p_ledger_id, n.name)
    ) then
        raise exception 'placeholder_name_member_conflict'
            using errcode = '23505', detail = 'placeholder_name_member_conflict';
    end if;
    foreach v_name in array coalesce(v_names, '{}'::text[]) loop
        insert into public.ledger_placeholder_member(ledger_id, display_name, created_by)
        values (p_ledger_id, v_name, auth.uid())
        on conflict (ledger_id, display_name collate "C") where claimed_by is null do nothing
        returning id into v_id;
        if v_id is null then
            select p.id into v_id from public.ledger_placeholder_member p
            where p.ledger_id = p_ledger_id and p.display_name collate "C" = v_name collate "C"
              and p.claimed_by is null for update;
            if not found then
                raise exception 'placeholder_name_conflict' using errcode = '23505', detail = 'placeholder_name_conflict';
            end if;
        end if;
        display_name := v_name;
        placeholder_id := v_id;
        return next;
    end loop;
exception when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'ledger_placeholder_member_unclaimed_name_unique' then
        raise exception 'placeholder_name_conflict' using errcode = '23505', detail = 'placeholder_name_conflict';
    end if;
    raise;
end;
$$;


ALTER FUNCTION "public"."ensure_ledger_placeholder_members"("p_ledger_id" "uuid", "p_display_names" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."entry_habit_tier"("p_record_id" "uuid", "p_created_by" "uuid") RETURNS integer
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case
        when exists (
            select 1 from public.transaction_record_import_source s
            where s.transaction_record_id = p_record_id
        ) then null
        when exists (
            select 1 from public.transaction_record r
            where r.id = p_record_id and r.created_via_api_token
        ) then null
        when p_created_by is not distinct from (select auth.uid()) then 1
        else 2
    end;
$$;


ALTER FUNCTION "public"."entry_habit_tier"("p_record_id" "uuid", "p_created_by" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."exchange_rate_on"("p_from" "text", "p_to" "text", "p_date" "date") RETURNS numeric
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if p_from is null or p_to is null or p_date is null then
        return null;
    end if;
    if p_from = p_to then
        return 1::numeric;
    end if;
    return (select r.rate from public.exchange_rate_with_date(p_from, p_to, p_date) r);
end;
$$;


ALTER FUNCTION "public"."exchange_rate_on"("p_from" "text", "p_to" "text", "p_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."exchange_rate_with_date"("p_from" "text", "p_to" "text", "p_date" "date") RETURNS TABLE("rate" numeric, "rate_date" "date")
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select
        case
            when p_from is null or p_to is null or p_date is null then null
            when p_from = p_to then 1::numeric
            when (p_from <> 'EUR' and src.rate_per_eur is null)
              or (p_to <> 'EUR' and dst.rate_per_eur is null) then null
            else (case when p_to = 'EUR' then 1::numeric else dst.rate_per_eur end)
                / (case when p_from = 'EUR' then 1::numeric else src.rate_per_eur end)
        end as rate,
        case
            when p_from is null or p_to is null or p_date is null then null
            when p_from = p_to then p_date
            when (p_from <> 'EUR' and src.rate_date is null)
              or (p_to <> 'EUR' and dst.rate_date is null) then null
            when p_from = 'EUR' then dst.rate_date
            when p_to = 'EUR' then src.rate_date
            else least(src.rate_date, dst.rate_date)
        end as rate_date
    from (select 1) anchor
    left join lateral (
        select candidates.rate_per_eur, candidates.rate_date
        from (
            (select r.rate_per_eur, r.rate_date, 0 as priority
             from public.exchange_rate r
             where r.currency = p_from and r.rate_date <= p_date
             order by r.rate_date desc limit 1)
            union all
            (select r.rate_per_eur, r.rate_date, 1 as priority
             from public.exchange_rate r
             where r.currency = p_from
             order by r.rate_date asc limit 1)
        ) candidates
        order by candidates.priority
        limit 1
    ) src on true
    left join lateral (
        select candidates.rate_per_eur, candidates.rate_date
        from (
            (select r.rate_per_eur, r.rate_date, 0 as priority
             from public.exchange_rate r
             where r.currency = p_to and r.rate_date <= p_date
             order by r.rate_date desc limit 1)
            union all
            (select r.rate_per_eur, r.rate_date, 1 as priority
             from public.exchange_rate r
             where r.currency = p_to
             order by r.rate_date asc limit 1)
        ) candidates
        order by candidates.priority
        limit 1
    ) dst on true;
$$;


ALTER FUNCTION "public"."exchange_rate_with_date"("p_from" "text", "p_to" "text", "p_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."forget_import_job_unit_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.transaction_record_id is null
       or new.transaction_record_id is not distinct from old.transaction_record_id then
        return null;
    end if;
    with removed as (
        delete from public.ledger_activity_target t
        where t.target_type = 'transaction_record'
          and t.target_id = new.transaction_record_id
          and t.change = 'create'
        returning t.activity_id
    )
    delete from public.ledger_activity a
    where a.id in (select activity_id from removed)
      and not exists (
          select 1 from public.ledger_activity_target t where t.activity_id = a.id
      );
    return null;
end;
$$;


ALTER FUNCTION "public"."forget_import_job_unit_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_applied_client_request"("p_request_id" "uuid") RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select transaction_record_id
    from public.client_request
    where request_id = p_request_id
      and user_id = auth.uid();
$$;


ALTER FUNCTION "public"."get_applied_client_request"("p_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_current_user_setup_ledger"() RETURNS TABLE("ledger_id" "uuid", "ledger_name" "text", "base_currency" "text", "setup_step" smallint, "setup_draft" "jsonb", "living_region" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select
        l.id,
        l.name,
        l.base_currency,
        l.setup_step,
        l.setup_draft,
        l.living_region
    from public.ledger l
    where l.owner_user_id = auth.uid()
      and l.setup_status = 'in_progress'
      and l.is_archived = false
      and public.current_user_has_ledger_role(l.id, array['owner']::text[])
    limit 1;
$$;


ALTER FUNCTION "public"."get_current_user_setup_ledger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ledger_default_root_categories"() RETURNS TABLE("name" "text", "icon_name" "text", "sort_order" integer)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select d.name, d.icon_name, d.sort_order
    from public.ledger_default_categories() d
    where d.parent_name is null
    order by d.sort_order;
$$;


ALTER FUNCTION "public"."get_ledger_default_root_categories"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ledger_invite_preview"("p_token" "text") RETURNS TABLE("invite_status" "text", "ledger_name" "text", "inviter_name" "text", "invite_role" "text", "is_placeholder_bound" boolean, "placeholder_display_name" "text")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_token_hash text;
begin
    if p_token is null or btrim(p_token) = '' or length(btrim(p_token)) > 256 then
        return query select 'invalid'::text, null::text, null::text, null::text, false, null::text;
        return;
    end if;

    v_token_hash := encode(extensions.digest(btrim(p_token), 'sha256'), 'hex');

    return query
    select
        case
            when auth.uid() is not null and exists (
                select 1
                from public.ledger_member lm
                where lm.ledger_id = li.ledger_id
                  and lm.user_id = auth.uid()
                  -- #816：绑定邀请与接受时一致，未移除成员行（active / invited）都视为已是成员；
                  -- 匿名邀请（历史数据）保持只看 active。
                  and (
                      lm.status = 'active'
                      or (li.placeholder_id is not null and lm.status <> 'removed')
                  )
            ) then 'already_member'
            when li.revoked_at is not null then 'revoked'
            when li.accepted_at is not null then 'accepted'
            when l.is_archived then 'invalid'
            else 'valid'
        end,
        l.name,
        coalesce(
            nullif(btrim(lds.display_name), ''),
            nullif(btrim(au.display_name), ''),
            '账本管理员'
        ),
        li.role,
        bound.is_bound,
        case when bound.is_bound then p.display_name else null::text end
    from public.ledger_invite li
    join public.ledger l on l.id = li.ledger_id
    join public.app_user au on au.id = li.inviter_user_id
    left join public.ledger_member_display_setting lds
      on lds.ledger_id = li.ledger_id
     and lds.user_id = li.inviter_user_id
    left join public.ledger_placeholder_member p
      on p.id = li.placeholder_id
     and p.ledger_id = li.ledger_id
    cross join lateral (
        select (
            p.id is not null
            and p.claimed_by is null
            and li.revoked_at is null
            and li.accepted_at is null
            and not l.is_archived
        ) as is_bound
    ) bound
    where li.token_hash = v_token_hash;

    if not found then
        return query select 'invalid'::text, null::text, null::text, null::text, false, null::text;
    end if;
end;
$$;


ALTER FUNCTION "public"."get_ledger_invite_preview"("p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_next_ledger_member_display_color"("p_ledger_id" "uuid") RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    with color_options(display_color, sort_order) as (
        values
            ('amber'::text, 1),
            ('sakura'::text, 2),
            ('lime'::text, 3),
            ('jade'::text, 4),
            ('sky'::text, 5),
            ('lavender'::text, 6)
    )
    select coalesce(
        (
            select option.display_color
            from color_options option
            where not exists (
                select 1
                from public.ledger_member lm
                join public.ledger_member_display_setting setting
                  on setting.ledger_id = lm.ledger_id
                 and setting.user_id = lm.user_id
                where lm.ledger_id = p_ledger_id
                  and lm.status = 'active'
                  and setting.display_color = option.display_color
            )
            order by option.sort_order
            limit 1
        ),
        'amber'
    );
$$;


ALTER FUNCTION "public"."get_next_ledger_member_display_color"("p_ledger_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_next_ledger_member_display_color"("p_ledger_id" "uuid") IS '按成员颜色预设顺序返回账本内第一个未被 active 成员使用的颜色；全部占用时回退 amber。';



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


ALTER FUNCTION "public"."get_or_create_transfer_fee_category"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_own_entry_time_span"() RETURNS TABLE("first_created_at" timestamp with time zone, "last_created_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select min(tr.created_at), max(tr.created_at)
    from public.transaction_record tr
    where tr.created_by = (select auth.uid())
      and tr.status = 'active'
      and not exists (
          select 1
          from public.transaction_record_import_source s
          where s.transaction_record_id = tr.id
      );
$$;


ALTER FUNCTION "public"."get_own_entry_time_span"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_own_entry_time_span"() IS '首页问候语用：本人亲手记的有效记录（不含导入）的最早与最近录入时间。';



CREATE OR REPLACE FUNCTION "public"."guard_balance_adjustment_item"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare v_type text;
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if tg_op = 'DELETE'
       and current_user = 'postgres'
       and current_setting('kuranote.purge_deleted_flow', true) = 'on'
       and exists (
           select 1 from public.transaction_record r
           where r.id = old.transaction_record_id and r.status = 'deleted'
       ) then
        return old;
    end if;
 select type into v_type from public.transaction_record where id=coalesce(new.transaction_record_id,old.transaction_record_id);
 if v_type='balance_adjustment' then
  if tg_op <> 'INSERT' or current_user <> 'postgres' then
   raise exception 'transaction_type_invalid' using errcode='22023',detail='transaction_type_invalid';
  end if;
  if new.category_id is not null or new.special_status is not null or new.balance_delta=0 or new.amount<>abs(new.balance_delta)
     or exists(select 1 from public.transaction_item where transaction_record_id=new.transaction_record_id) then
   raise exception 'items_invalid' using errcode='22023',detail='items_invalid';
  end if;
 end if;
 return coalesce(new,old);
end;
$$;


ALTER FUNCTION "public"."guard_balance_adjustment_item"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_balance_adjustment_record"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
 if tg_op='INSERT' and new.type='balance_adjustment' and current_user<>'postgres' then
  raise exception 'permission_denied' using errcode='42501',detail='permission_denied';
 end if;
 if tg_op='UPDATE' and (old.type='balance_adjustment' or new.type='balance_adjustment') then
  if new.type is distinct from old.type or new.created_by is distinct from old.created_by or new.ledger_id is distinct from old.ledger_id or new.id is distinct from old.id
     or (new.status is distinct from old.status and current_user<>'postgres') then
   raise exception 'transaction_type_invalid' using errcode='22023',detail='transaction_type_invalid';
  end if;
 end if;
 return new;
end;
$$;


ALTER FUNCTION "public"."guard_balance_adjustment_record"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_discount_link_target"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."guard_discount_link_target"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_ledger_setup_state"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.setup_status is not distinct from old.setup_status
       and new.setup_step is not distinct from old.setup_step
       and new.setup_draft is not distinct from old.setup_draft then
        return new;
    end if;

    if old.setup_status = 'completed' then
        raise exception 'ledger_setup_not_in_progress'
            using errcode = '55000', detail = 'ledger_setup_not_in_progress';
    end if;

    if current_setting('app.allow_ledger_setup_update', true) is distinct from 'true' then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."guard_ledger_setup_state"() OWNER TO "postgres";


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


ALTER FUNCTION "public"."guard_system_category"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_transaction_item_discount"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."guard_transaction_item_discount"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_auth_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    insert into public.app_user (
        id,
        display_name,
        email
    )
    values (
        new.id,
        coalesce(
            nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
            nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
            '未命名用户'
        ),
        null
    )
    on conflict (id) do nothing;

    return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_auth_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_job_active_records"("p_job_id" "uuid", "p_ledger_id" "uuid") RETURNS TABLE("transaction_record_id" "uuid", "seq" integer, "updated_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select record_row.id, unit_row.seq, record_row.updated_at
    from public.import_job_unit unit_row
    join public.transaction_record record_row
      on record_row.id = unit_row.transaction_record_id
     and record_row.ledger_id = p_ledger_id
     and record_row.status = 'active'
    where unit_row.job_id = p_job_id
      and unit_row.status = 'succeeded';
$$;


ALTER FUNCTION "public"."import_job_active_records"("p_job_id" "uuid", "p_ledger_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."import_job" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "source" "text" NOT NULL,
    "file_name" "text" NOT NULL,
    "status" "text" DEFAULT 'preparing'::"text" NOT NULL,
    "holder_mapping" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "expense_item_ids" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "time_zone_offset_minutes" integer DEFAULT 0 NOT NULL,
    "photo_chunk_count" integer DEFAULT 0 NOT NULL,
    "photo_total" integer DEFAULT 0 NOT NULL,
    "photo_done_count" integer DEFAULT 0 NOT NULL,
    "total_count" integer DEFAULT 0 NOT NULL,
    "success_count" integer DEFAULT 0 NOT NULL,
    "failure_count" integer DEFAULT 0 NOT NULL,
    "holder_missing_count" integer DEFAULT 0 NOT NULL,
    "created_placeholder_count" integer DEFAULT 0 NOT NULL,
    "lease_until" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "finished_at" timestamp with time zone,
    "undone_at" timestamp with time zone,
    "undo_started_at" timestamp with time zone,
    CONSTRAINT "import_job_created_placeholder_count_check" CHECK (("created_placeholder_count" >= 0)),
    CONSTRAINT "import_job_failure_count_check" CHECK (("failure_count" >= 0)),
    CONSTRAINT "import_job_file_name_check" CHECK ((("length"("file_name") >= 1) AND ("length"("file_name") <= 255))),
    CONSTRAINT "import_job_holder_missing_count_check" CHECK (("holder_missing_count" >= 0)),
    CONSTRAINT "import_job_photo_chunk_count_check" CHECK ((("photo_chunk_count" >= 0) AND ("photo_chunk_count" <= 100))),
    CONSTRAINT "import_job_photo_done_count_check" CHECK (("photo_done_count" >= 0)),
    CONSTRAINT "import_job_photo_total_check" CHECK (("photo_total" >= 0)),
    CONSTRAINT "import_job_source_check" CHECK (("source" = ANY (ARRAY['excel'::"text", 'suishouji'::"text"]))),
    CONSTRAINT "import_job_status_check" CHECK (("status" = ANY (ARRAY['preparing'::"text", 'running'::"text", 'completed'::"text", 'stopped'::"text"]))),
    CONSTRAINT "import_job_success_count_check" CHECK (("success_count" >= 0)),
    CONSTRAINT "import_job_time_zone_offset_minutes_check" CHECK ((("time_zone_offset_minutes" >= '-840'::integer) AND ("time_zone_offset_minutes" <= 840))),
    CONSTRAINT "import_job_total_count_check" CHECK (("total_count" >= 0))
);


ALTER TABLE "public"."import_job" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_job_activity_summary"("p_job" "public"."import_job") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select jsonb_build_object(
        'name', p_job.file_name,
        'role', null,
        'successCount', p_job.success_count,
        'failureCount', p_job.failure_count
    );
$$;


ALTER FUNCTION "public"."import_job_activity_summary"("p_job" "public"."import_job") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_job_linked_income_records"("p_job_id" "uuid", "p_ledger_id" "uuid") RETURNS TABLE("transaction_record_id" "uuid")
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select distinct income_record.id
    from public.import_job_active_records(p_job_id, p_ledger_id) active_row
    join public.transaction_item target_item
      on target_item.ledger_id = p_ledger_id
     and target_item.transaction_record_id = active_row.transaction_record_id
    join (
        select refund_link.refunded_item_id as target_item_id,
               refund_link.refund_income_item_id as income_item_id
        from public.transaction_item_refund_link refund_link
        where refund_link.ledger_id = p_ledger_id
        union all
        select reimbursement_link.target_expense_item_id,
               reimbursement_link.reimbursement_income_item_id
        from public.transaction_item_reimbursement_link reimbursement_link
        where reimbursement_link.ledger_id = p_ledger_id
    ) link_row
      on link_row.target_item_id = target_item.id
    join public.transaction_item income_item
      on income_item.ledger_id = p_ledger_id
     and income_item.id = link_row.income_item_id
    join public.transaction_record income_record
      on income_record.ledger_id = p_ledger_id
     and income_record.id = income_item.transaction_record_id
     and income_record.status = 'active'
    where not exists (
        select 1
        from public.import_job_active_records(p_job_id, p_ledger_id) imported_row
        where imported_row.transaction_record_id = income_record.id
    );
$$;


ALTER FUNCTION "public"."import_job_linked_income_records"("p_job_id" "uuid", "p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_job_undo_available"("p_job" "public"."import_job") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_job.undo_started_at is not null
        or (p_job.finished_at is not null
            and p_job.finished_at >= now() - interval '30 minutes');
$$;


ALTER FUNCTION "public"."import_job_undo_available"("p_job" "public"."import_job") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."import_job_undo_summary"("p_job_id" "uuid") RETURNS TABLE("record_count" integer, "photo_count" integer, "edited_count" integer, "linked_count" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_job public.import_job;
begin
    v_job := public.require_own_import_job(p_job_id);
    if not public.import_job_undo_available(v_job) then
        raise exception 'import_undo_expired'
            using errcode = 'P0001', detail = 'import_undo_expired';
    end if;
    return query
    with linked as (
        select linked_row.transaction_record_id
        from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
    ),
    deleted as (
        select active_row.transaction_record_id
        from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        union all
        select linked.transaction_record_id from linked
    )
    select
        (select count(*)::integer
         from public.import_job_active_records(p_job_id, v_job.ledger_id)),
        (select count(*)::integer
         from public.transaction_attachment attachment_row
         join deleted on deleted.transaction_record_id = attachment_row.transaction_record_id
         where attachment_row.ledger_id = v_job.ledger_id),
        (select count(*)::integer
         from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
         where v_job.finished_at is not null
           and active_row.updated_at > v_job.finished_at),
        (select count(*)::integer from linked);
end;
$$;


ALTER FUNCTION "public"."import_job_undo_summary"("p_job_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."initialize_ledger_default_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_root record;
    v_child record;
    v_parent_id uuid;
begin
    for v_root in
        select d.category_type, d.name, d.icon_name, d.color, d.sort_order
        from public.ledger_default_categories() d
        where d.parent_name is null
        order by d.sort_order
    loop
        insert into public.category (
            ledger_id,
            parent_id,
            type,
            name,
            icon_name,
            color,
            sort_order,
            created_by,
            updated_by
        )
        select
            p_ledger_id,
            null,
            v_root.category_type,
            v_root.name,
            v_root.icon_name,
            v_root.color,
            v_root.sort_order,
            p_user_id,
            p_user_id
        where not exists (
            select 1
            from public.category c
            where c.ledger_id = p_ledger_id
              and c.parent_id is null
              and c.type = v_root.category_type
              and c.is_archived = false
              and lower(c.name) = lower(v_root.name)
        );
    end loop;

    -- 小分类按所属大分类的排序、再按自身排序写入。
    for v_child in
        select child.category_type, child.parent_name, child.name, child.icon_name, child.color, child.sort_order
        from public.ledger_default_categories() child
        join public.ledger_default_categories() root
          on root.parent_name is null
         and root.category_type = child.category_type
         and root.name = child.parent_name
        order by root.sort_order, child.sort_order
    loop
        select c.id
        into v_parent_id
        from public.category c
        where c.ledger_id = p_ledger_id
          and c.parent_id is null
          and c.type = v_child.category_type
          and c.is_archived = false
          and lower(c.name) = lower(v_child.parent_name)
        limit 1;

        if v_parent_id is null then
            raise exception 'default_parent_category_missing' using errcode = '22023';
        end if;

        insert into public.category (
            ledger_id,
            parent_id,
            type,
            name,
            icon_name,
            color,
            sort_order,
            created_by,
            updated_by
        )
        select
            p_ledger_id,
            v_parent_id,
            v_child.category_type,
            v_child.name,
            v_child.icon_name,
            v_child.color,
            v_child.sort_order,
            p_user_id,
            p_user_id
        where not exists (
            select 1
            from public.category c
            where c.ledger_id = p_ledger_id
              and c.parent_id = v_parent_id
              and c.type = v_child.category_type
              and c.is_archived = false
              and lower(c.name) = lower(v_child.name)
        );
    end loop;
end;
$$;


ALTER FUNCTION "public"."initialize_ledger_default_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."initialize_ledger_default_data"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform public.initialize_ledger_default_data_without_merchant_tags(
        p_ledger_id,
        p_user_id
    );

    insert into public.merchant_tags (
        ledger_id, name, icon, sort_order, created_by
    )
    select p_ledger_id, defaults.name, defaults.icon, defaults.sort_order, p_user_id
    from (
        select
            case public.request_locale()
                when 'ja' then t.name_ja
                when 'en' then t.name_en
                else t.name_zh
            end as name,
            t.icon,
            t.sort_order
        from (
            values
            ('超市', 'スーパー', 'Supermarkets', 'supermarket', 0),
            ('便利店', 'コンビニ', 'Convenience stores', 'convenience-store', 1),
            ('餐饮', '飲食', 'Dining', 'dining', 2),
            ('百货店', '百貨店', 'Department stores', 'department-store', 3),
            ('电商', 'ネット通販', 'Online shopping', 'parcel', 4),
            ('旅行', '旅行', 'Travel', 'airplane', 5),
            ('通讯', '通信', 'Telecom', 'telecom', 6),
            ('生活', '生活', 'Living', 'home', 7)
        ) t(name_zh, name_ja, name_en, icon, sort_order)
    ) defaults
    where not exists (
        select 1
        from public.merchant_tags mt
        where mt.ledger_id = p_ledger_id
          and mt.is_archived = false
          and lower(mt.name) = lower(defaults.name)
    );
end;
$$;


ALTER FUNCTION "public"."initialize_ledger_default_data"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."initialize_ledger_default_data_without_merchant_tags"("p_ledger_id" "uuid", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if p_ledger_id is null then
        raise exception 'ledger_id_required' using errcode = '22023';
    end if;

    if p_user_id is null then
        raise exception 'user_id_required' using errcode = '22023';
    end if;

    if not exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.user_id = p_user_id
          and lm.status = 'active'
          and au.status = 'active'
    ) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    insert into public.merchant (
        ledger_id,
        name,
        website_url,
        note,
        sort_order,
        created_by,
        updated_by
    )
    select
        p_ledger_id,
        default_merchant.name,
        null,
        null,
        default_merchant.sort_order,
        p_user_id,
        p_user_id
    from (
        values
        ('業務スーパー', 10),
        ('肉のハナマサ', 20),
        ('天满市场', 30),
        ('コノミヤ', 40),
        ('KOHYO超市', 50),
        ('A-PRICE超市', 60),
        ('LIFE', 70),
        ('Amazon', 80),
        ('Rakuten', 90),
        ('日本铁路', 100),
        ('三菱UFJ', 110),
        ('罗森', 120),
        ('FamilyMart', 130),
        ('711', 140),
        ('DAILY', 150),
        ('小松制造厂便利店', 160),
        ('中华物产店', 170),
        ('UR团地', 180),
        ('机场', 190),
        ('大阪ガス', 200),
        ('株式会社共逹', 210),
        ('Eliss umeda', 220),
        ('任天堂', 230),
        ('堂吉诃德', 240),
        ('麦当劳', 250),
        ('UBER', 260),
        ('THE NORTH FACE', 270),
        ('伊藤久右卫门-宇治抹茶', 280),
        ('优衣库', 290),
        ('WORKMAN', 300),
        ('各种小商铺', 310),
        ('自动贩卖机', 320),
        ('CHATGPT', 330),
        ('苹果', 340),
        ('邮局', 350),
        ('松本清', 360),
        ('友都巴喜', 370),
        ('环球影城', 380),
        ('Can★Do', 390),
        ('HOMECENTER', 400),
        ('爱电王', 410),
        ('BIKE SHARE', 420),
        ('自行车てるてる', 430),
        ('大阪出入境管理局', 440),
        ('大阪市政府', 450),
        ('JAF自动车联盟', 460),
        ('日本政府（保险）', 470),
        ('Tackle Berry（二手渔具）', 480),
        ('不二家', 490),
        ('SoftBank', 500),
        ('三井住友', 510),
        ('圣巴拿巴医院', 520),
        ('BIJOUPIKO', 530),
        ('株式会社アジティス', 540),
        ('吉野家', 550)
    ) as default_merchant(name, sort_order)
    where not exists (
        select 1
        from public.merchant m
        where m.ledger_id = p_ledger_id
          and m.is_archived = false
          and lower(m.name) = lower(default_merchant.name)
    );

    insert into public.merchant_alias (
        merchant_id,
        alias,
        locale,
        sort_order,
        created_by,
        updated_by
    )
    select
        m.id,
        default_alias.alias,
        default_alias.locale,
        default_alias.sort_order,
        p_user_id,
        p_user_id
    from (
        values
            ('業務スーパー', '业务超市', 'zh-Hans', 10),
            ('業務スーパー', 'Gyomu Super', 'en', 20),
            ('肉のハナマサ', '牛头店', 'zh-Hans', 10),
            ('肉のハナマサ', '肉之花正', 'zh-Hans', 20),
            ('天满市场', '天満市场', 'zh-Hans', 10),
            ('天满市场', 'Tenma Market', 'en', 20),
            ('コノミヤ', 'Konomiya', 'en', 10),
            ('コノミヤ', '近江屋超市', 'zh-Hans', 20),
            ('KOHYO超市', '光洋超市', 'zh-Hans', 10),
            ('KOHYO超市', 'KOHYO', 'en', 20),
            ('A-PRICE超市', 'A-PRICE', 'en', 10),
            ('A-PRICE超市', '批发超市', 'zh-Hans', 20),
            ('LIFE', 'ライフ', 'ja', 10),
            ('LIFE', '来福', 'zh-Hans', 20),
            ('Amazon', '亚马逊', 'zh-Hans', 10),
            ('Amazon', 'アマゾン', 'ja', 20),
            ('Rakuten', '乐天', 'zh-Hans', 10),
            ('Rakuten', '楽天', 'ja', 20),
            ('日本铁路', 'JR', 'en', 10),
            ('日本铁路', '日本鉄道', 'ja', 20),
            ('三菱UFJ', 'MUFG', 'en', 10),
            ('三菱UFJ', '三菱银行', 'zh-Hans', 20),
            ('罗森', 'Lawson', 'en', 10),
            ('罗森', 'ローソン', 'ja', 20),
            ('FamilyMart', '全家', 'zh-Hans', 10),
            ('FamilyMart', 'ファミマ', 'ja', 20),
            ('711', '7-Eleven', 'en', 10),
            ('711', 'セブン', 'ja', 20),
            ('DAILY', 'Daily Yamazaki', 'en', 10),
            ('DAILY', 'デイリー', 'ja', 20),
            ('小松制造厂便利店', '小松便利店', 'zh-Hans', 10),
            ('小松制造厂便利店', 'Komatsu Shop', 'en', 20),
            ('中华物产店', '中华超市', 'zh-Hans', 10),
            ('中华物产店', '中国物产店', 'zh-Hans', 20),
            ('UR团地', 'UR住宅', 'zh-Hans', 10),
            ('UR团地', 'UR賃貸', 'ja', 20),
            ('机场', '空港', 'ja', 10),
            ('机场', 'Airport', 'en', 20),
            ('大阪ガス', '大阪煤气', 'zh-Hans', 10),
            ('大阪ガス', 'Osaka Gas', 'en', 20),
            ('株式会社共逹', '共逹', 'zh-Hans', 10),
            ('株式会社共逹', '公司收入', 'zh-Hans', 20),
            ('Eliss umeda', '梅田美容', 'zh-Hans', 10),
            ('Eliss umeda', 'Eliss梅田', 'zh-Hans', 20),
            ('任天堂', 'Nintendo', 'en', 10),
            ('任天堂', 'ニンテンドー', 'ja', 20),
            ('堂吉诃德', 'Don Quijote', 'en', 10),
            ('堂吉诃德', 'ドンキ', 'ja', 20),
            ('麦当劳', 'McDonald''s', 'en', 10),
            ('麦当劳', 'マクドナルド', 'ja', 20),
            ('UBER', 'Uber Eats', 'en', 10),
            ('UBER', '优步', 'zh-Hans', 20),
            ('THE NORTH FACE', '北面', 'zh-Hans', 10),
            ('THE NORTH FACE', 'TNF', 'en', 20),
            ('伊藤久右卫门-宇治抹茶', '伊藤久右卫门', 'zh-Hans', 10),
            ('伊藤久右卫门-宇治抹茶', '宇治抹茶', 'zh-Hans', 20),
            ('优衣库', 'UNIQLO', 'en', 10),
            ('优衣库', 'ユニクロ', 'ja', 20),
            ('WORKMAN', '工作人', 'zh-Hans', 10),
            ('WORKMAN', 'ワークマン', 'ja', 20),
            ('各种小商铺', '小商铺', 'zh-Hans', 10),
            ('各种小商铺', '杂货店', 'zh-Hans', 20),
            ('自动贩卖机', '自贩机', 'zh-Hans', 10),
            ('自动贩卖机', 'Vending Machine', 'en', 20),
            ('CHATGPT', 'ChatGPT', 'en', 10),
            ('CHATGPT', 'OpenAI', 'en', 20),
            ('苹果', 'Apple', 'en', 10),
            ('苹果', 'アップル', 'ja', 20),
            ('邮局', '日本邮便', 'zh-Hans', 10),
            ('邮局', '郵便局', 'ja', 20),
            ('松本清', 'Matsukiyo', 'en', 10),
            ('松本清', 'マツキヨ', 'ja', 20),
            ('友都巴喜', 'Yodobashi', 'en', 10),
            ('友都巴喜', 'ヨドバシ', 'ja', 20),
            ('环球影城', 'USJ', 'en', 10),
            ('环球影城', 'Universal Studios Japan', 'en', 20),
            ('Can★Do', 'CanDo', 'en', 10),
            ('Can★Do', '百元店', 'zh-Hans', 20),
            ('HOMECENTER', 'Home Center', 'en', 10),
            ('HOMECENTER', 'ホームセンター', 'ja', 20),
            ('爱电王', 'Edion', 'en', 10),
            ('爱电王', 'エディオン', 'ja', 20),
            ('BIKE SHARE', '共享单车', 'zh-Hans', 10),
            ('BIKE SHARE', 'Bike Share', 'en', 20),
            ('自行车てるてる', '自行车Teruteru', 'zh-Hans', 10),
            ('自行车てるてる', 'てるてる', 'ja', 20),
            ('大阪出入境管理局', '入管', 'zh-Hans', 10),
            ('大阪出入境管理局', '大阪入管', 'ja', 20),
            ('大阪市政府', '大阪市役所', 'ja', 10),
            ('大阪市政府', '市政府', 'zh-Hans', 20),
            ('JAF自动车联盟', 'JAF', 'en', 10),
            ('JAF自动车联盟', '日本自动车联盟', 'zh-Hans', 20),
            ('日本政府（保险）', '日本保险', 'zh-Hans', 10),
            ('日本政府（保险）', '政府保险', 'zh-Hans', 20),
            ('Tackle Berry（二手渔具）', 'Tackle Berry', 'en', 10),
            ('Tackle Berry（二手渔具）', '二手渔具', 'zh-Hans', 20),
            ('不二家', 'Fujiya', 'en', 10),
            ('不二家', 'ペコちゃん', 'ja', 20),
            ('SoftBank', '软银', 'zh-Hans', 10),
            ('SoftBank', 'ソフトバンク', 'ja', 20),
            ('三井住友', 'SMBC', 'en', 10),
            ('三井住友', '三井住友银行', 'zh-Hans', 20),
            ('圣巴拿巴医院', 'St. Barnabas', 'en', 10),
            ('圣巴拿巴医院', '圣巴拿巴', 'zh-Hans', 20),
            ('BIJOUPIKO', 'Bijou Piko', 'en', 10),
            ('BIJOUPIKO', '珠宝店', 'zh-Hans', 20),
            ('株式会社アジティス', 'アジティス', 'ja', 10),
            ('株式会社アジティス', 'Agitis', 'en', 20),
            ('吉野家', 'Yoshinoya', 'en', 10),
            ('吉野家', 'よしのや', 'ja', 20)
    ) as default_alias(merchant_name, alias, locale, sort_order)
    join public.merchant m
      on m.ledger_id = p_ledger_id
     and m.is_archived = false
     and lower(m.name) = lower(default_alias.merchant_name)
    where not exists (
        select 1
        from public.merchant_alias ma
        where ma.merchant_id = m.id
          and ma.is_archived = false
          and lower(ma.alias) = lower(default_alias.alias)
    );

    perform public.initialize_ledger_default_categories(p_ledger_id, p_user_id);
end;
$$;


ALTER FUNCTION "public"."initialize_ledger_default_data_without_merchant_tags"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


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


ALTER FUNCTION "public"."initialize_ledger_system_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."initialize_system_categories_after_setup"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
  perform public.initialize_ledger_system_categories(new.id, new.owner_user_id);
  return new;
end;
$$;


ALTER FUNCTION "public"."initialize_system_categories_after_setup"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_email_registered"("p_email" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from auth.users u
        where pg_catalog.lower(u.email) = pg_catalog.lower(pg_catalog.btrim(p_email))
    );
$$;


ALTER FUNCTION "public"."is_email_registered"("p_email" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."is_email_registered"("p_email" "text") IS '供服务端注册流程精确判断邮箱是否已存在，仅允许 service_role 执行。';



CREATE OR REPLACE FUNCTION "public"."is_stored_website_icon_url"("p_icon_url" "text", "p_website_url" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE PARALLEL SAFE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select coalesce(
        p_icon_url = substring(p_icon_url from '^https://[A-Za-z0-9.-]+(?::[0-9]{1,5})?')
            || '/storage/v1/object/public/website-icons/'
            || public.website_icon_object_key(p_website_url),
        false
    );
$$;


ALTER FUNCTION "public"."is_stored_website_icon_url"("p_icon_url" "text", "p_website_url" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_valid_transfer_amount"("p_amount" numeric) RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_amount is not null
       and p_amount > 0
       and p_amount < 1000000000000
       and p_amount = round(p_amount, 2);
$$;


ALTER FUNCTION "public"."is_valid_transfer_amount"("p_amount" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."keep_api_connection_warm"() RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
end;
$$;


ALTER FUNCTION "public"."keep_api_connection_warm"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_active_member_display_name_exists"("p_ledger_id" "uuid", "p_display_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_member lm
        join public.app_user au
          on au.id = lm.user_id
        left join public.ledger_member_display_setting lds
          on lds.ledger_id = lm.ledger_id
         and lds.user_id = lm.user_id
        where lm.ledger_id = p_ledger_id
          and lm.status = 'active'
          and au.status = 'active'
          and coalesce(nullif(btrim(lds.display_name), ''), btrim(au.display_name)) collate "C"
              = btrim(p_display_name) collate "C"
    );
$$;


ALTER FUNCTION "public"."ledger_active_member_display_name_exists"("p_ledger_id" "uuid", "p_display_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_activity_filter_group"("p_target_type" "text") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case
        when p_target_type = 'import' then 'transaction_record'
        when p_target_type in ('member', 'invite') then 'ledger'
        when p_target_type = 'merchant_tag' then 'merchant'
        else p_target_type
    end;
$$;


ALTER FUNCTION "public"."ledger_activity_filter_group"("p_target_type" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_activity_log_only_type"("p_target_type" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_target_type in ('ledger', 'member', 'invite', 'import', 'recurring');
$$;


ALTER FUNCTION "public"."ledger_activity_log_only_type"("p_target_type" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_activity_target" (
    "activity_id" "uuid" NOT NULL,
    "target_type" "text" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "change" "text" NOT NULL,
    "before" "jsonb",
    "after" "jsonb",
    "summary" "jsonb" NOT NULL,
    CONSTRAINT "ledger_activity_target_change_check" CHECK (("change" = ANY (ARRAY['create'::"text", 'update'::"text", 'delete'::"text", 'restore'::"text"]))),
    CONSTRAINT "ledger_activity_target_target_type_check" CHECK (("target_type" = ANY (ARRAY['transaction_record'::"text", 'merchant'::"text", 'category'::"text", 'account'::"text", 'merchant_tag'::"text", 'ledger'::"text", 'member'::"text", 'invite'::"text", 'import'::"text", 'recurring'::"text"])))
);


ALTER TABLE "public"."ledger_activity_target" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_activity_target_undo_phase"("p_target" "public"."ledger_activity_target") RETURNS integer
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case
        when p_target.target_type = 'transaction_record' then 2
        when p_target.change in ('create', 'restore') then 3
        when p_target.target_type = 'merchant_tag' then -1
        when p_target.change = 'update' then 0
        else 1
    end;
$$;


ALTER FUNCTION "public"."ledger_activity_target_undo_phase"("p_target" "public"."ledger_activity_target") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_activity" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "actor_user_id" "uuid",
    "tx_id" "xid8" NOT NULL,
    "undo_of" "uuid",
    "undone_at" timestamp with time zone,
    "undone_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "api_token_id" "uuid" DEFAULT (NULLIF(("auth"."jwt"() ->> 'api_token_id'::"text"), ''::"text"))::"uuid"
);


ALTER TABLE "public"."ledger_activity" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_activity_target_undo_status"("p_activity" "public"."ledger_activity", "p_target" "public"."ledger_activity_target") RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case
        when public.ledger_activity_log_only_type(p_target.target_type) then 'unsupported'
        when p_activity.undo_of is not null or p_activity.undone_at is not null then 'done'
        when p_target.after is null
             or p_activity.created_at < now() - make_interval(days => public.ledger_activity_undo_days())
            then 'expired'
        -- 商家、分类、账户：之后又被改过的不能撤；只有管理员能撤。
        when p_target.target_type <> 'transaction_record' then case
            when not exists (
                select 1
                from public.ledger_entity_activity_state s
                where s.target_type = p_target.target_type
                  and s.target_id = p_target.target_id
                  and s.snapshot = p_target.after
            ) then 'changed'
            when not public.current_user_can_manage_ledger(p_activity.ledger_id) then 'forbidden'
            else 'ok'
        end
        -- 只换了商家 / 分类（合并）的记录，有退款报销关联也能改回。
        when not public.transaction_record_activity_reference_only(p_target.before, p_target.after)
             and (
                 coalesce((p_target.before ->> 'linked')::boolean, false)
                 or coalesce((p_target.after ->> 'linked')::boolean, false)
             )
            then 'linked'
        when not exists (
            select 1
            from public.transaction_record_activity_state s
            where s.transaction_record_id = p_target.target_id
              and s.snapshot = p_target.after
        ) then 'changed'
        when not exists (
            select 1
            from public.transaction_record tr
            join public.ledger_member lm
              on lm.ledger_id = tr.ledger_id
             and lm.user_id = auth.uid()
             and lm.status = 'active'
            join public.app_user au on au.id = lm.user_id and au.status = 'active'
            where tr.id = p_target.target_id
              and (lm.role in ('owner', 'admin') or (lm.role = 'member' and tr.created_by = auth.uid()))
        ) then 'forbidden'
        else 'ok'
    end;
$$;


ALTER FUNCTION "public"."ledger_activity_target_undo_status"("p_activity" "public"."ledger_activity", "p_target" "public"."ledger_activity_target") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_activity_undo_days"() RETURNS integer
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select 7;
$$;


ALTER FUNCTION "public"."ledger_activity_undo_days"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_default_categories"() RETURNS TABLE("category_type" "text", "parent_name" "text", "name" "text", "icon_name" "text", "color" "text", "sort_order" integer)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    with base(category_type, parent_zh, name_zh, name_ja, name_en, icon_name, color, sort_order) as (
        values
        ('income', null, '工资收入', '給与収入', 'Salary', 'income', '#D1FAE5', 10),
        ('income', null, '其他收入', 'その他の収入', 'Other income', 'expense', '#DBEAFE', 20),
        ('expense', null, '饮食', '食費', 'Food', 'dining', '#FEE2E2', 30),
        ('expense', null, '住房', '住まい', 'Housing', 'home', '#FEF3C7', 40),
        ('expense', null, '出行', '交通', 'Transport', 'train', '#A5F3FC', 50),
        ('expense', null, '穿衣', '衣服・美容', 'Clothing & beauty', 'dress', '#E9D5FF', 60),
        ('expense', null, '玩耍', '娯楽', 'Entertainment', 'game', '#FCE7F3', 70),
        ('expense', null, '医疗', '医療', 'Medical', 'medicine', '#FED7AA', 80),
        ('expense', null, '教育', '教育', 'Education', 'books', '#BFDBFE', 90),
        ('expense', null, '通讯', '通信', 'Communication', 'electronics', '#DDD6FE', 100),
        ('expense', null, '人情', '交際費', 'Social & gifts', 'social-gift', '#BBF7D0', 110),
        ('expense', null, '金融', '税・保険', 'Taxes & insurance', 'cash', '#FDE68A', 120),
        ('income', '工资收入', '工资', '給与', 'Wages', 'cash', '#D1FAE5', 10),
        ('income', '工资收入', '奖金', '賞与', 'Bonus', 'gift', '#D1FAE5', 20),
        ('income', '工资收入', '职务手当', '職務手当', 'Position allowance', 'work', '#D1FAE5', 30),
        ('income', '工资收入', '资格手当', '資格手当', 'Qualification allowance', 'bonus', '#D1FAE5', 50),
        ('income', '工资收入', '住房手当', '住宅手当', 'Housing allowance', 'home', '#D1FAE5', 60),
        ('income', '工资收入', '通勤手当', '通勤手当', 'Commuting allowance', 'train', '#D1FAE5', 70),
        ('income', '工资收入', '结婚手当', '結婚手当', 'Marriage allowance', 'wedding', '#D1FAE5', 80),
        ('income', '其他收入', '理财收益', '運用益', 'Investment income', 'investment', '#DBEAFE', 10),
        ('income', '其他收入', '活动返现', 'キャンペーン還元', 'Promotion cashback', 'work', '#DBEAFE', 20),
        ('income', '其他收入', '其他收入', 'その他の収入', 'Other income', 'income', '#DBEAFE', 40),
        ('income', '其他收入', '退押金', '敷金返還', 'Deposit refund', 'deposit', '#DBEAFE', 50),
        ('income', '其他收入', '現金還元', '現金還元', 'Cash rebate', 'cash', '#DBEAFE', 60),
        ('income', '其他收入', '利息スーパーフウツ', '普通預金利息', 'Savings interest', 'bank', '#DBEAFE', 70),
        ('income', '其他收入', 'デビットキャンペン', 'デビットキャンペーン', 'Debit card promotion', 'gift', '#DBEAFE', 80),
        ('income', '其他收入', '退税', '税金還付', 'Tax refund', 'tax', '#DBEAFE', 90),
        ('expense', '饮食', '做饭食材/调料', '食材・調味料', 'Groceries', 'groceries', '#FEE2E2', 10),
        ('expense', '饮食', '便当', '弁当', 'Bento', 'bento', '#FEE2E2', 20),
        ('expense', '饮食', '外食', '外食', 'Eating out', 'noodles', '#FEE2E2', 30),
        ('expense', '饮食', '水果', '果物', 'Fruit', 'fruit', '#FEE2E2', 40),
        ('expense', '饮食', '零食', 'お菓子', 'Snacks', 'snack', '#FEE2E2', 50),
        ('expense', '饮食', '饮料', '飲み物', 'Drinks', 'juice', '#FEE2E2', 60),
        ('expense', '饮食', '外卖', 'デリバリー', 'Delivery', 'delivery', '#FEE2E2', 70),
        ('expense', '住房', '房租', '家賃', 'Rent', 'home', '#FEF3C7', 10),
        ('expense', '住房', '物业费', '管理費', 'Management fee', 'apartment', '#FEF3C7', 20),
        ('expense', '住房', '水', '水道', 'Water', 'water', '#FEF3C7', 30),
        ('expense', '住房', '电', '電気', 'Electricity', 'electricity', '#FEF3C7', 40),
        ('expense', '住房', '煤气', 'ガス', 'Gas', 'gas-fire', '#FEF3C7', 50),
        ('expense', '住房', '日常用品', '日用品', 'Household goods', 'toiletries', '#FEF3C7', 60),
        ('expense', '住房', '家具', '家具', 'Furniture', 'furniture', '#FEF3C7', 70),
        ('expense', '住房', '家电', '家電', 'Appliances', 'appliance', '#FEF3C7', 80),
        ('expense', '住房', '人工费', '工事・修理費', 'Repairs & labor', 'home-repair', '#FEF3C7', 90),
        ('expense', '住房', '宿舍费', '寮費', 'Dormitory fee', 'dormitory', '#FEF3C7', 100),
        ('expense', '出行', 'JR地铁公交', '電車・バス', 'Train & bus', 'train', '#A5F3FC', 10),
        ('expense', '出行', '高铁大巴新干线', '新幹線・高速バス', 'Bullet train & coach', 'bullet-train', '#A5F3FC', 20),
        ('expense', '出行', '飞机票', '航空券', 'Flights', 'airplane', '#A5F3FC', 30),
        ('expense', '出行', '船票', '船', 'Ferry', 'ship', '#A5F3FC', 40),
        ('expense', '出行', '打车', 'タクシー', 'Taxi', 'taxi', '#A5F3FC', 50),
        ('expense', '出行', '租车', 'レンタカー', 'Car rental', 'car', '#A5F3FC', 60),
        ('expense', '出行', '油费', 'ガソリン代', 'Fuel', 'gas', '#A5F3FC', 70),
        ('expense', '出行', '过路费', '高速料金', 'Tolls', 'road', '#A5F3FC', 80),
        ('expense', '出行', '停车费', '駐車場代', 'Parking', 'parking', '#A5F3FC', 90),
        ('expense', '出行', '保养', '車の整備', 'Car maintenance', 'car-maintenance', '#A5F3FC', 100),
        ('expense', '出行', '共享单车', 'シェアサイクル', 'Bike share', 'bicycle', '#A5F3FC', 110),
        ('expense', '出行', '自行车用品', '自転車用品', 'Bike supplies', 'repair-tools', '#A5F3FC', 120),
        ('expense', '穿衣', '上衣', 'トップス', 'Tops', 'shirt', '#E9D5FF', 10),
        ('expense', '穿衣', '下裤', 'ボトムス', 'Bottoms', 'pants', '#E9D5FF', 20),
        ('expense', '穿衣', '鞋子', '靴', 'Shoes', 'shoes', '#E9D5FF', 30),
        ('expense', '穿衣', '内衣裤', '下着', 'Underwear', 'underwear', '#E9D5FF', 40),
        ('expense', '穿衣', '饰品', 'アクセサリー', 'Accessories', 'jewelry', '#E9D5FF', 50),
        ('expense', '穿衣', '美容美发', '美容院', 'Hair & beauty salon', 'hair-salon', '#E9D5FF', 60),
        ('expense', '穿衣', '化妆品', '化粧品', 'Cosmetics', 'cosmetics', '#E9D5FF', 70),
        ('expense', '穿衣', '护肤品', 'スキンケア', 'Skincare', 'toiletries', '#E9D5FF', 80),
        ('expense', '玩耍', '游戏', 'ゲーム', 'Games', 'game', '#FCE7F3', 10),
        ('expense', '玩耍', '纪念品', 'お土産・記念品', 'Souvenirs', 'gift', '#FCE7F3', 20),
        ('expense', '玩耍', '钓鱼', '釣り', 'Fishing', 'fishing', '#FCE7F3', 30),
        ('expense', '玩耍', '门票', '入場券', 'Tickets', 'ticket', '#FCE7F3', 40),
        ('expense', '玩耍', 'KTV', 'カラオケ', 'Karaoke', 'karaoke', '#FCE7F3', 50),
        ('expense', '玩耍', '旅行服务费', '旅行代金', 'Travel services', 'travel', '#FCE7F3', 60),
        ('expense', '玩耍', '酒店费', '宿泊費', 'Hotels', 'hotel', '#FCE7F3', 70),
        ('expense', '玩耍', '结婚', '結婚', 'Wedding', 'wedding', '#FCE7F3', 80),
        ('expense', '玩耍', '换汇手续费', '両替手数料', 'Currency exchange fees', 'exchange', '#FCE7F3', 90),
        ('expense', '医疗', '药费', '薬代', 'Medicine', 'medicine', '#FED7AA', 10),
        ('expense', '医疗', '检查费', '検査費', 'Medical checkups', 'hospital', '#FED7AA', 20),
        ('expense', '医疗', '治疗费', '治療費', 'Treatment', 'treatment', '#FED7AA', 30),
        ('expense', '医疗', '保健品', 'サプリメント', 'Supplements', 'wellness', '#FED7AA', 40),
        ('expense', '教育', '网课', 'オンライン講座', 'Online courses', 'online-course', '#BFDBFE', 10),
        ('expense', '教育', '资料费', '教材費', 'Study materials', 'reading', '#BFDBFE', 20),
        ('expense', '教育', '打印费', '印刷代', 'Printing', 'printing', '#BFDBFE', 30),
        ('expense', '教育', '学费报名费', '学費・受験料', 'Tuition & exam fees', 'education', '#BFDBFE', 40),
        ('expense', '通讯', 'APP订阅费', 'アプリ・サブスク', 'App subscriptions', 'subscription', '#DDD6FE', 10),
        ('expense', '通讯', '话费', '携帯料金', 'Phone bill', 'phone', '#DDD6FE', 20),
        ('expense', '通讯', '网费', 'ネット料金', 'Internet', 'internet', '#DDD6FE', 30),
        ('expense', '通讯', '快递费', '送料', 'Shipping', 'parcel', '#DDD6FE', 40),
        ('expense', '通讯', '电子数码', '電子機器', 'Electronics', 'electronics', '#DDD6FE', 50),
        ('expense', '人情', '份子钱', 'ご祝儀・香典', 'Gift money', 'gift', '#BBF7D0', 10),
        ('expense', '人情', '特产', '手土産', 'Local specialties', 'souvenir', '#BBF7D0', 20),
        ('expense', '人情', '小费', 'チップ', 'Tips', 'coin', '#BBF7D0', 30),
        ('expense', '金融', '厚生年金', '厚生年金', 'Employee pension', 'cash', '#FDE68A', 10),
        ('expense', '金融', '国民年金', '国民年金', 'National pension', 'cash', '#FDE68A', 20),
        ('expense', '金融', '健康保险', '健康保険', 'Health insurance', 'hospital', '#FDE68A', 30),
        ('expense', '金融', '雇佣保险', '雇用保険', 'Employment insurance', 'insurance', '#FDE68A', 40),
        ('expense', '金融', '个人所得税', '所得税', 'Income tax', 'tax', '#FDE68A', 50),
        ('expense', '金融', '子育支援金', '子育て支援金', 'Childcare support levy', 'baby', '#FDE68A', 60),
        ('expense', '金融', '自行车保险', '自転車保険', 'Bicycle insurance', 'bicycle', '#FDE68A', 70),
        ('expense', '金融', '罚款', '罰金', 'Fines', 'fine', '#FDE68A', 80),
        ('expense', '金融', '故乡纳税', 'ふるさと納税', 'Furusato tax donation', 'furusato-tax', '#FDE68A', 90),
        ('expense', '金融', '办事手续费', '各種手数料', 'Service fees', 'bank', '#FDE68A', 100)
    ),
    localized as (
        select
            b.*,
            case public.request_locale()
                when 'ja' then b.name_ja
                when 'en' then b.name_en
                else b.name_zh
            end as localized_name
        from base b
    )
    select
        child.category_type,
        parent.localized_name,
        child.localized_name,
        child.icon_name,
        child.color,
        child.sort_order
    from localized child
    left join localized parent
      on child.parent_zh is not null
     and parent.parent_zh is null
     and parent.category_type = child.category_type
     and parent.name_zh = child.parent_zh;
$$;


ALTER FUNCTION "public"."ledger_default_categories"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_deletion_allows_delete"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
           select 1 from public.ledger_deletion_context c
           join public.ledger l on l.id = c.ledger_id
           where c.transaction_id = pg_current_xact_id()
             and c.ledger_id = p_ledger_id and c.user_id = auth.uid()
             and l.owner_user_id = auth.uid() and l.setup_status = 'completed'
       );
$$;


ALTER FUNCTION "public"."ledger_deletion_allows_delete"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_entity_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_snapshot jsonb;
begin
    if p_target_type = 'merchant' then
        select jsonb_build_object(
            'name', m.name,
            'note', m.note,
            'websiteUrl', m.website_url,
            'archived', m.is_archived,
            'aliases', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'id', ma.id, 'alias', ma.alias, 'preferred', ma.is_preferred
                ) order by ma.sort_order, ma.created_at, ma.id)
                from public.merchant_alias ma
                where ma.merchant_id = m.id and not ma.is_archived
            ), '[]'::jsonb),
            'tagIds', coalesce((
                select jsonb_agg(l.tag_id order by l.tag_id)
                from public.merchant_tag_links l
                where l.merchant_id = m.id
            ), '[]'::jsonb)
        )
        into v_snapshot
        from public.merchant m
        where m.id = p_target_id;
    elsif p_target_type = 'category' then
        select jsonb_build_object(
            'type', c.type,
            'parentId', c.parent_id,
            'name', c.name,
            'iconName', c.icon_name,
            'color', c.color,
            'archived', c.is_archived
        )
        into v_snapshot
        from public.category c
        where c.id = p_target_id;
    elsif p_target_type = 'account' then
        select jsonb_build_object(
            'name', a.name,
            'type', a.type,
            'currency', a.currency,
            'closingDay', a.closing_day,
            'paymentDueDay', a.payment_due_day,
            'creditLimit', a.credit_limit,
            'websiteUrl', a.website_url,
            'archived', a.is_archived,
            'holders', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'userId', h.user_id,
                    'placeholderId', h.placeholder_id,
                    'role', h.role,
                    'shareRatio', h.share_ratio
                ) order by h.role, h.user_id, h.placeholder_id)
                from public.account_holder h
                where h.account_id = a.id
            ), '[]'::jsonb)
        )
        into v_snapshot
        from public.account a
        where a.id = p_target_id;
    elsif p_target_type = 'merchant_tag' then
        select jsonb_build_object(
            'name', mt.name,
            'icon', mt.icon,
            'archived', mt.is_archived
        )
        into v_snapshot
        from public.merchant_tags mt
        where mt.id = p_target_id;
    end if;
    return v_snapshot;
end;
$$;


ALTER FUNCTION "public"."ledger_entity_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_entity_activity_summary"("p_target_type" "text", "p_snapshot" "jsonb") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case when p_snapshot is null then null else jsonb_build_object(
        'name', p_snapshot ->> 'name',
        'archived', coalesce((p_snapshot ->> 'archived')::boolean, false),
        'kind', case p_target_type
            when 'category' then p_snapshot ->> 'type'
            when 'account' then p_snapshot ->> 'type'
        end,
        'parentId', case when p_target_type = 'category' then p_snapshot -> 'parentId' end
    ) end;
$$;


ALTER FUNCTION "public"."ledger_entity_activity_summary"("p_target_type" "text", "p_snapshot" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_id_in_recurring_entry"("p_ledger_id" "uuid", "p_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.recurring_entry e
        where e.ledger_id = p_ledger_id
          and strpos(e.template::text, p_id::text) > 0
    );
$$;


ALTER FUNCTION "public"."ledger_id_in_recurring_entry"("p_ledger_id" "uuid", "p_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_id_in_undoable_activity"("p_ledger_id" "uuid", "p_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger_activity a
        join public.ledger_activity_target t on t.activity_id = a.id
        where a.ledger_id = p_ledger_id
          and a.created_at >= now() - make_interval(days => public.ledger_activity_undo_days())
          and (
              t.target_id = p_id
              or strpos(coalesce(t.before::text, ''), p_id::text) > 0
              or strpos(coalesce(t.after::text, ''), p_id::text) > 0
          )
    );
$$;


ALTER FUNCTION "public"."ledger_id_in_undoable_activity"("p_ledger_id" "uuid", "p_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setting_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case p_target_type
        when 'ledger' then (
            select jsonb_build_object(
                'name', l.name,
                'baseCurrency', l.base_currency,
                'specialStatusEnabled', l.transaction_item_special_status_enabled,
                'multiAccountPaymentEnabled', l.multi_account_payment_enabled
            )
            from public.ledger l
            where l.id = p_target_id and l.setup_status = 'completed'
        )
        when 'member' then (
            select jsonb_build_object(
                'userId', lm.user_id,
                'role', lm.role,
                'status', lm.status,
                'name', coalesce(setting.display_name, au.display_name)
            )
            from public.ledger_member lm
            left join public.app_user au on au.id = lm.user_id
            left join public.ledger_member_display_setting setting
              on setting.ledger_id = lm.ledger_id and setting.user_id = lm.user_id
            where lm.id = p_target_id
        )
        when 'invite' then (
            select jsonb_build_object(
                'role', li.role,
                'status', case
                    when li.accepted_at is not null then 'accepted'
                    when li.revoked_at is not null then 'revoked'
                    else 'pending'
                end,
                'name', p.display_name
            )
            from public.ledger_invite li
            left join public.ledger_placeholder_member p on p.id = li.placeholder_id
            where li.id = p_target_id
        )
        -- 定期记账：生成起始日（关掉再开时自动调整）不算修改。记什么只保留列表 / 详情要显示的摘要。
        when 'recurring' then (
            select jsonb_build_object(
                'name', e.name,
                'enabled', e.enabled,
                'dueAction', e.due_action,
                'autoTime', to_char(e.auto_time, 'HH24:MI'),
                'endDate', e.end_date,
                'schedule', jsonb_build_object(
                    'frequency', e.frequency,
                    'dayRule', e.day_rule,
                    'dayOfMonth', e.day_of_month,
                    'month', e.month,
                    'weekday', e.weekday,
                    'holidayShift', e.holiday_shift,
                    'holidayCountry', e.holiday_country,
                    'startDate', e.start_date,
                    'endDate', e.end_date
                ),
                'content', jsonb_build_object(
                    'type', e.template ->> 'type',
                    'merchantId', e.template -> 'merchantId',
                    'accountId', coalesce(
                        e.template -> 'accountId',
                        e.template -> 'payments' -> 0 -> 'accountId'
                    ),
                    'targetAccountId', e.template -> 'transferTargetAccountId',
                    'amount', case
                        when e.template ->> 'type' = 'transfer' then e.template -> 'transferAmount'
                        else (
                            select to_jsonb(coalesce(sum((i ->> 'amount')::numeric), 0))
                            from jsonb_array_elements(coalesce(e.template -> 'items', '[]'::jsonb)) i
                        )
                    end,
                    'categoryIds', (
                        select coalesce(jsonb_agg(i -> 'categoryId'), '[]'::jsonb)
                        from jsonb_array_elements(coalesce(e.template -> 'items', '[]'::jsonb)) i
                    ),
                    'note', e.template -> 'note'
                )
            )
            from public.recurring_entry e
            where e.id = p_target_id
        )
    end;
$$;


ALTER FUNCTION "public"."ledger_setting_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setting_activity_summary"("p_snapshot" "jsonb", "p_fallback" "jsonb") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case when p_snapshot is null then null else jsonb_build_object(
        'name', coalesce(p_snapshot ->> 'name', p_fallback ->> 'name', ''),
        'role', p_snapshot ->> 'role',
        'successCount', null,
        'failureCount', null
    ) end;
$$;


ALTER FUNCTION "public"."ledger_setting_activity_summary"("p_snapshot" "jsonb", "p_fallback" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setup_abandonment_allows_delete"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_ledger_id::text = nullif(current_setting('app.ledger_setup_abandonment_ledger_id', true), '')
       and exists (select 1 from public.ledger l where l.id = p_ledger_id
           and l.owner_user_id = auth.uid() and l.setup_status = 'in_progress' and not l.is_archived);
$$;


ALTER FUNCTION "public"."ledger_setup_abandonment_allows_delete"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setup_completion_allows_insert"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_ledger_id is not null
       and p_ledger_id::text = nullif(current_setting('app.ledger_setup_completion_ledger_id', true), '')
       and exists (
           select 1
           from public.ledger l
           where l.id = p_ledger_id
             and l.owner_user_id = auth.uid()
             and l.setup_status = 'in_progress'
             and l.is_archived = false
       );
$$;


ALTER FUNCTION "public"."ledger_setup_completion_allows_insert"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ledger_setup_is_completed"("p_ledger_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select exists (
        select 1
        from public.ledger l
        where l.id = p_ledger_id
          and l.setup_status = 'completed'
    );
$$;


ALTER FUNCTION "public"."ledger_setup_is_completed"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."list_account_ids_with_transactions"("p_ledger_id" "uuid") RETURNS TABLE("account_id" "uuid")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select a.id
    from public.account a
    where a.ledger_id = p_ledger_id
      and public.current_user_is_active_ledger_member(p_ledger_id)
      and public.account_has_transactions(a.ledger_id, a.id)
    order by a.id;
$$;


ALTER FUNCTION "public"."list_account_ids_with_transactions"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."list_category_record_counts"("p_ledger_id" "uuid") RETURNS TABLE("category_id" "uuid", "record_count" integer)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."list_category_record_counts"("p_ledger_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_category_record_counts"("p_ledger_id" "uuid") IS '合并小分类选择对象时显示的各小分类有效记录笔数。';



CREATE OR REPLACE FUNCTION "public"."list_current_user_ledger_display_names"() RETURNS TABLE("ledger_id" "uuid", "ledger_name" "text", "display_name" "text")
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select
        l.id,
        l.name,
        coalesce(nullif(btrim(lds.display_name), ''), btrim(au.display_name))
    from public.ledger_member lm
    join public.ledger l
      on l.id = lm.ledger_id
    join public.app_user au
      on au.id = lm.user_id
    left join public.ledger_member_display_setting lds
      on lds.ledger_id = lm.ledger_id
     and lds.user_id = lm.user_id
    where lm.user_id = auth.uid()
      and lm.status = 'active'
      and au.status = 'active'
      and l.is_archived = false
      and l.setup_status = 'completed'
    order by lm.joined_at asc nulls last, lm.created_at asc, lm.ledger_id asc;
$$;


ALTER FUNCTION "public"."list_current_user_ledger_display_names"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."list_dashboard_account_usage_counts"("p_ledger_id" "uuid", "p_previous_month_start" timestamp with time zone, "p_current_month_start" timestamp with time zone, "p_next_month_start" timestamp with time zone) RETURNS TABLE("account_id" "uuid", "current_month_count" integer, "previous_month_count" integer)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select
        m.account_id,
        count(distinct tr.id) filter (
            where tr.transaction_at >= p_current_month_start
        )::integer,
        count(distinct tr.id) filter (
            where tr.transaction_at < p_current_month_start
        )::integer
    from public.transaction_record tr
    join public.transaction_account_movement m
        on m.transaction_record_id = tr.id
       and m.ledger_id = tr.ledger_id
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.transaction_at >= p_previous_month_start
      and tr.transaction_at < p_next_month_start
    group by m.account_id;
$$;


ALTER FUNCTION "public"."list_dashboard_account_usage_counts"("p_ledger_id" "uuid", "p_previous_month_start" timestamp with time zone, "p_current_month_start" timestamp with time zone, "p_next_month_start" timestamp with time zone) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_dashboard_account_usage_counts"("p_ledger_id" "uuid", "p_previous_month_start" timestamp with time zone, "p_current_month_start" timestamp with time zone, "p_next_month_start" timestamp with time zone) IS '首页账户余额排序用：各账户当月与上月被有效记录使用的笔数。';



CREATE OR REPLACE FUNCTION "public"."list_merchant_record_counts"("p_ledger_id" "uuid") RETURNS TABLE("merchant_id" "uuid", "record_count" integer)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select tr.merchant_id, count(*)::integer
    from public.transaction_record tr
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.merchant_id is not null
    group by tr.merchant_id;
$$;


ALTER FUNCTION "public"."list_merchant_record_counts"("p_ledger_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_merchant_record_counts"("p_ledger_id" "uuid") IS '商家合并选择目标时显示的各商家有效记录笔数。';



CREATE OR REPLACE FUNCTION "public"."list_orphan_import_job_files"("p_limit" integer) RETURNS TABLE("name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select object_row.name
    from storage.objects object_row
    where object_row.bucket_id = 'import-job-files'
      and object_row.created_at < now() - interval '1 hour'
      and not exists (
          select 1
          from public.import_job job_row
          where job_row.id::text = (storage.foldername(object_row.name))[2]
      )
    order by object_row.created_at
    limit p_limit;
$$;


ALTER FUNCTION "public"."list_orphan_import_job_files"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."list_pending_ledger_invites"("p_ledger_id" "uuid") RETURNS TABLE("invite_id" "uuid", "invite_role" "text", "created_at" timestamp with time zone, "invite_token" "text", "placeholder_id" "uuid")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_can_manage boolean;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null then
        raise exception 'ledger_required'
            using errcode = '22023', detail = 'ledger_required';
    end if;

    if not exists (
        select 1
        from public.ledger_member lm
        where lm.ledger_id = p_ledger_id
          and lm.user_id = v_user_id
          and lm.status = 'active'
    ) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    v_can_manage := public.current_user_can_manage_ledger(p_ledger_id);

    return query
    select
        li.id,
        li.role,
        li.created_at,
        case when v_can_manage then li.invite_token else null::text end,
        li.placeholder_id
    from public.ledger_invite li
    where li.ledger_id = p_ledger_id
      and li.accepted_at is null
      and li.revoked_at is null
    order by li.created_at desc, li.id;
end;
$$;


ALTER FUNCTION "public"."list_pending_ledger_invites"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_filtered_transaction_page"("p_ledger_id" "uuid", "p_scope" "text", "p_query" "text" DEFAULT ''::"text", "p_merchant_priority_id" "uuid" DEFAULT NULL::"uuid", "p_special_statuses" "text"[] DEFAULT NULL::"text"[], "p_settled" boolean DEFAULT false, "p_offset" integer DEFAULT 0, "p_limit" integer DEFAULT 20, "p_history_merchant_id" "uuid" DEFAULT NULL::"uuid", "p_link_kind" "text" DEFAULT NULL::"text", "p_month" "date" DEFAULT NULL::"date") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    SET "plan_cache_mode" TO 'force_generic_plan'
    AS $$
begin
    return (
    with args as (
        select
            lower(left(trim(coalesce(p_query, '')), 80)) as term,
            regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') as amount_term
    ),
    history_merchants as materialized (
        select array(
            select distinct expense_record.merchant_id
            from public.transaction_record income_record
            join public.transaction_item income_item
              on income_item.transaction_record_id = income_record.id
             and income_item.ledger_id = income_record.ledger_id
            join lateral (
                select link.refunded_item_id as expense_item_id
                from public.transaction_item_refund_link link
                where p_link_kind = 'refund'
                  and link.refund_income_item_id = income_item.id
                  and link.ledger_id = income_item.ledger_id
                  and link.refund_amount > 0
                union all
                select link.target_expense_item_id
                from public.transaction_item_reimbursement_link link
                where p_link_kind = 'reimbursement'
                  and link.reimbursement_income_item_id = income_item.id
                  and link.ledger_id = income_item.ledger_id
                  and link.reimbursement_amount > 0
            ) history on true
            join public.transaction_item expense_item
              on expense_item.id = history.expense_item_id
             and expense_item.ledger_id = income_item.ledger_id
            join public.transaction_record expense_record
              on expense_record.id = expense_item.transaction_record_id
             and expense_record.ledger_id = expense_item.ledger_id
             and expense_record.status = 'active'
            where p_scope = 'candidates'
              and not coalesce(p_settled, false)
              and p_history_merchant_id is not null
              and (select public.current_user_is_active_ledger_member(p_ledger_id))
              and income_record.ledger_id = p_ledger_id
              and income_record.merchant_id = p_history_merchant_id
              and income_record.status = 'active'
              and expense_record.merchant_id is not null
        ) as ids
    ),
    candidate_accounts as materialized (
        select id, ledger_id, currency, name
        from public.account
        where p_scope = 'candidates' and ledger_id = p_ledger_id
    ),
    candidate_base as (
        select
            tr.id as record_id,
            ti.id as item_id,
            tr.transaction_at,
            tr.created_at,
            tr.merchant_id,
            tr.note as record_note,
            ti.note as item_note,
            cat.name as category_name,
            parent_cat.name as parent_category_name,
            first_payment.account_name,
            ti.amount as item_amount,
            greatest(
                ti.amount
                - coalesce(link_totals.positive_refund_amount, 0::numeric)
                - coalesce(link_totals.positive_reimbursement_amount, 0::numeric),
                0::numeric
            ) as business_net_amount,
            ti.sort_order,
            (
                ti.amount - coalesce(link_totals.refund_amount, 0::numeric)
                          - coalesce(link_totals.reimbursement_amount, 0::numeric) <= 0
                or (ti.manually_settled and
                    coalesce(link_totals.positive_refund_amount, 0::numeric)
                    + coalesce(link_totals.positive_reimbursement_amount, 0::numeric) > 0)
            ) as settled,
            coalesce(preferred_alias.alias, m.name) as preferred_merchant_name,
            coalesce(nullif(trim(setting.display_name), ''), au.display_name) as recorder_name
        from public.transaction_record tr
        join public.transaction_item ti
          on ti.transaction_record_id = tr.id and ti.ledger_id = tr.ledger_id
        -- 候选净额最终按零截断，无需重算各笔关联的时间轴分摊和超额部分。
        -- 无关联时不执行带汇率查询和窗口函数的抵扣计算。
        left join lateral (
            select
                sum(allocation.converted_amount) filter (where allocation.is_refund) as refund_amount,
                sum(allocation.converted_amount) filter (where not allocation.is_refund) as reimbursement_amount,
                sum(allocation.converted_amount) filter (where allocation.is_refund and allocation.converted_amount > 0) as positive_refund_amount,
                sum(allocation.converted_amount) filter (where not allocation.is_refund and allocation.converted_amount > 0) as positive_reimbursement_amount
            from (
                select ti.id where exists (
                    select 1 from public.transaction_item_refund_link link
                    where link.ledger_id = ti.ledger_id and link.refunded_item_id = ti.id
                ) or exists (
                    select 1 from public.transaction_item_reimbursement_link link
                    where link.ledger_id = ti.ledger_id and link.target_expense_item_id = ti.id
                )
            ) linked_expense
            cross join lateral public.transaction_link_allocations(tr.ledger_id, linked_expense.id) allocation
        ) link_totals on true
        join public.category cat
          on cat.id = ti.category_id and cat.ledger_id = ti.ledger_id
         and cat.type = 'expense'
        left join public.category parent_cat
          on parent_cat.id = cat.parent_id and parent_cat.ledger_id = cat.ledger_id
        left join public.merchant m
          on m.id = tr.merchant_id and m.ledger_id = tr.ledger_id
        -- 列表显示的是首选别名；搜索必须与 MerchantRepository 的显示名称一致。
        left join lateral (
            select ma.alias
            from public.merchant_alias ma
            where ma.merchant_id = tr.merchant_id
              and ma.is_preferred
              and not ma.is_archived
            limit 1
        ) preferred_alias on true
        left join public.app_user au on au.id = tr.created_by
        left join public.ledger_member_display_setting setting
          on setting.ledger_id = tr.ledger_id and setting.user_id = tr.created_by
        left join lateral (
            select a.currency, a.name as account_name
            from public.transaction_payment payment
            join candidate_accounts a
              on a.id = payment.account_id and a.ledger_id = payment.ledger_id
            where payment.ledger_id = tr.ledger_id
              and payment.transaction_record_id = tr.id
            order by payment.sort_order, payment.id
            limit 1
        ) first_payment on true
        where p_scope = 'candidates'
          and tr.ledger_id = p_ledger_id
          and tr.status = 'active'
          and tr.type = 'normal'
          and (
              p_month is null
              or (
                  tr.transaction_at >= (date_trunc('month', p_month::timestamp) at time zone 'Asia/Tokyo')
                  and tr.transaction_at < ((date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'Asia/Tokyo')
              )
          )
          and (select public.current_user_is_active_ledger_member(p_ledger_id))
          and (
              coalesce(array_length(p_special_statuses, 1), 0) = 0
              or ti.special_status::text = any(p_special_statuses)
          )
    ),
    candidate_decorated as (
        select
            candidate_base.*,
            first_value(item_note) over (
                partition by record_id order by sort_order, item_id
            ) as first_item_note,
            sum(business_net_amount) over (partition by record_id) as record_amount,
            bool_or(
                strpos(trim_scale(item_amount)::text, (select amount_term from args)) > 0
            ) over (partition by record_id) as any_item_amount_match
        from candidate_base
    ),
    candidate_matched as (
        select candidate_decorated.*
        from candidate_decorated
        cross join args
        where args.term = ''
           or strpos(lower(coalesce(preferred_merchant_name, '')), args.term) > 0
           or strpos(lower(coalesce(record_note, first_item_note, '')), args.term) > 0
           or strpos(lower(coalesce(item_note, '')), args.term) > 0
           or strpos(lower(coalesce(account_name, '')), args.term) > 0
           or strpos(lower(coalesce(category_name, '')), args.term) > 0
           or strpos(lower(coalesce(parent_category_name, '')), args.term) > 0
           or strpos(lower(coalesce(recorder_name, '')), args.term) > 0
           or (
               args.amount_term ~ '[0-9]'
               and (
                   any_item_amount_match
                   or strpos(abs(trim_scale(record_amount))::text, args.amount_term) > 0
               )
           )
    ),
    candidate_classified as materialized (
        select merchant_id,
            case
                when business_net_amount > 0 and business_net_amount < item_amount then 'partial'
                when p_link_kind = 'refund' and merchant_id = p_merchant_priority_id then 'sameMerchant'
                when merchant_id = any(array(select unnest(ids) from history_merchants)) then 'history'
                else 'other'
            end as group_key
        from candidate_matched
        where not settled
    ),
    candidate_group_counts as (
        select
            count(*) filter (where group_key = 'history') as history,
            count(*) filter (where group_key = 'sameMerchant') as same_merchant,
            count(*) filter (where group_key = 'other') as other,
            count(*) filter (where group_key = 'partial') as partial
        from candidate_classified
    ),
    history_names as (
        select coalesce(jsonb_agg(distinct coalesce(preferred_alias.alias, m.name)
            order by coalesce(preferred_alias.alias, m.name)), '[]'::jsonb) as names
        from public.merchant m
        left join lateral (
            select ma.alias
            from public.merchant_alias ma
            where ma.merchant_id = m.id and ma.is_preferred and not ma.is_archived
            limit 1
        ) preferred_alias on true
        where m.ledger_id = p_ledger_id
          and m.id = any(array(select unnest(ids) from history_merchants))
          and exists (
              select 1 from candidate_classified c
              where c.group_key = 'history' and c.merchant_id = m.id
          )
    ),
    record_matched as (
        select
            matched.record_id,
            null::uuid as item_id,
            matched.transaction_at,
            matched.created_at,
            matched.merchant_id,
            null::integer as sort_order,
            false as settled
        from public.transaction_search_matched_records(p_ledger_id, p_query) matched
        where p_scope = 'records'
          -- #1275：明细搜索按月份分组时，分组内流水只读取该月（Asia/Tokyo）。
          and (
              p_month is null
              or (
                  matched.transaction_at >= (date_trunc('month', p_month::timestamp) at time zone 'Asia/Tokyo')
                  and matched.transaction_at < ((date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'Asia/Tokyo')
              )
          )
    ),
    all_matches as (
        select
            record_id, item_id, transaction_at, created_at, merchant_id, sort_order,
            coalesce(nullif(btrim(item_note), ''), nullif(btrim(record_note), '')) as candidate_note,
            not settled and business_net_amount > 0 and business_net_amount < item_amount as partial
        from candidate_matched
        where settled = p_settled
        union all
        select
            record_id, item_id, transaction_at, created_at, merchant_id, sort_order,
            null::text as candidate_note,
            false as partial
        from record_matched
    ),
    ordered_page as (
        select
            record_id,
            item_id,
            candidate_note,
            row_number() over (
                order by
                    case
                        when p_scope = 'candidates' and not coalesce(p_settled, false) and partial then 3
                        when p_scope = 'candidates' and not coalesce(p_settled, false)
                          and p_link_kind = 'refund' and merchant_id = p_merchant_priority_id then 0
                        when p_scope = 'candidates'
                          and coalesce(merchant_id = any(array(select unnest(ids) from history_merchants)), false) then
                            case when p_link_kind = 'refund' and not coalesce(p_settled, false) then 1 else 0 end
                        when p_scope = 'candidates' and merchant_id = p_merchant_priority_id then 1
                        else 2
                    end,
                    transaction_at desc,
                    created_at desc,
                    record_id desc,
                    sort_order asc nulls last,
                    item_id asc nulls last
            ) as ordinal
        from all_matches
    ),
    page as (
        select *
        from ordered_page
        where ordinal > greatest(p_offset, 0)
          and ordinal <= greatest(p_offset, 0) + least(greatest(p_limit, 1), 50) + 1
    )
    select jsonb_build_object(
        'entries', coalesce((
            select jsonb_agg(
                jsonb_build_object('recordId', record_id, 'itemId', item_id)
                || case when p_scope = 'candidates'
                  then jsonb_build_object('note', candidate_note)
                  else '{}'::jsonb end
                order by ordinal
            )
            from page
            where ordinal <= greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
        ), '[]'::jsonb),
        'nextOffset', case
            when exists (
                select 1 from page
                where ordinal > greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
            ) then greatest(p_offset, 0) + least(greatest(p_limit, 1), 50)
            else null
        end,
        'settledCount', (
            select count(*) from candidate_matched where settled
        ),
        'totalCount', (
            select count(*) from all_matches
        )
    ) || case when p_scope = 'candidates'
        then jsonb_build_object('historyMerchantIds', (select ids from history_merchants))
             || case when p_offset = 0 and not coalesce(p_settled, false)
                 then jsonb_build_object(
                     'groupCounts',
                     (select jsonb_build_object(
                         'history', history,
                         'sameMerchant', same_merchant,
                         'other', other,
                         'partial', partial
                     ) from candidate_group_counts),
                     'historyMerchantNames', (select names from history_names)
                 )
                 else '{}'::jsonb
             end
        else '{}'::jsonb
    end
    );
end;
$$;


ALTER FUNCTION "public"."load_filtered_transaction_page"("p_ledger_id" "uuid", "p_scope" "text", "p_query" "text", "p_merchant_priority_id" "uuid", "p_special_statuses" "text"[], "p_settled" boolean, "p_offset" integer, "p_limit" integer, "p_history_merchant_id" "uuid", "p_link_kind" "text", "p_month" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_frequent_transaction_merchants"("p_ledger_id" "uuid", "p_limit" integer) RETURNS TABLE("merchant_id" "uuid", "record_count" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select r.merchant_id, count(*) as record_count
    from public.transaction_record r
    join public.merchant m on m.id = r.merchant_id and m.ledger_id = r.ledger_id
    where r.ledger_id = p_ledger_id and r.status = 'active'
      and not m.is_archived and public.current_user_is_active_ledger_member(p_ledger_id)
      and public.entry_habit_tier(r.id, r.created_by) = 1
    group by r.merchant_id
    order by record_count desc, r.merchant_id
    limit greatest(p_limit, 0);
$$;


ALTER FUNCTION "public"."load_frequent_transaction_merchants"("p_ledger_id" "uuid", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_item_note_categories"("p_ledger_id" "uuid", "p_notes" "text"[]) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."load_item_note_categories"("p_ledger_id" "uuid", "p_notes" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_ledger_activities"("p_ledger_id" "uuid", "p_limit" integer DEFAULT 20, "p_before_created_at" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_before_id" "uuid" DEFAULT NULL::"uuid", "p_actor_user_id" "uuid" DEFAULT NULL::"uuid", "p_target_type" "text" DEFAULT NULL::"text", "p_day" "date" DEFAULT NULL::"date", "p_time_zone" "text" DEFAULT 'Asia/Tokyo'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_result jsonb;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_is_active_ledger_member(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;
    if p_day is not null and (p_time_zone is null or not exists (select 1 from pg_timezone_names where name = p_time_zone)) then
        raise exception 'invalid_time_zone' using errcode = '22023';
    end if;

    select coalesce(jsonb_agg(row_data order by created_at desc, id desc), '[]'::jsonb)
    into v_result
    from (
        select
            a.id,
            a.created_at,
            jsonb_build_object(
                'id', a.id,
                'actorUserId', a.actor_user_id,
                'createdAt', a.created_at,
                'undoOf', a.undo_of,
                'undoneAt', a.undone_at,
                'undoneBy', a.undone_by,
                'targetCount', target_count.n,
                'targets', (
                    select coalesce(jsonb_agg(jsonb_build_object(
                        'targetType', t.target_type,
                        'targetId', t.target_id,
                        'change', t.change,
                        'summary', t.summary,
                        'undoStatus', public.ledger_activity_target_undo_status(a, t),
                        -- 改前 / 改后只给单个对象的操作，以及合并里的商家 / 分类（详情里显示对比）。
                        'before', case
                            when target_count.n = 1 or t.target_type <> 'transaction_record' then t.before
                        end,
                        'after', case
                            when target_count.n = 1 or t.target_type <> 'transaction_record' then t.after
                        end
                    ) order by t.target_type = 'transaction_record', t.target_type <> 'merchant_tag', t.target_id), '[]'::jsonb)
                    from (
                        select t2.*
                        from public.ledger_activity_target t2
                        where t2.activity_id = a.id
                        order by t2.target_type = 'transaction_record', t2.target_type <> 'merchant_tag', t2.target_id
                        limit 50
                    ) t
                )
            ) as row_data
        from public.ledger_activity a
        cross join lateral (
            select count(*) as n from public.ledger_activity_target t3 where t3.activity_id = a.id
        ) target_count
        where a.ledger_id = p_ledger_id
          and (p_actor_user_id is null or a.actor_user_id = p_actor_user_id)
          and (
              p_target_type is null
              or exists (
                  select 1 from public.ledger_activity_target t4
                  where t4.activity_id = a.id
                    and public.ledger_activity_filter_group(t4.target_type) = p_target_type
              )
          )
          and (
              p_day is null
              or (
                  a.created_at >= (p_day::timestamp at time zone p_time_zone)
                  and a.created_at < ((p_day + 1)::timestamp at time zone p_time_zone)
              )
          )
          and (
              p_before_created_at is null
              or (a.created_at, a.id) < (p_before_created_at, p_before_id)
          )
        order by a.created_at desc, a.id desc
        limit least(greatest(coalesce(p_limit, 20), 1), 100)
    ) page;

    return v_result;
end;
$$;


ALTER FUNCTION "public"."load_ledger_activities"("p_ledger_id" "uuid", "p_limit" integer, "p_before_created_at" timestamp with time zone, "p_before_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_day" "date", "p_time_zone" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_ledger_activity_day_counts"("p_ledger_id" "uuid", "p_actor_user_id" "uuid" DEFAULT NULL::"uuid", "p_target_type" "text" DEFAULT NULL::"text", "p_time_zone" "text" DEFAULT 'Asia/Tokyo'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_result jsonb;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_is_active_ledger_member(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;
    if p_time_zone is null or not exists (select 1 from pg_timezone_names where name = p_time_zone) then
        raise exception 'invalid_time_zone' using errcode = '22023';
    end if;

    select coalesce(jsonb_agg(jsonb_build_object('day', day, 'count', n) order by day desc), '[]'::jsonb)
    into v_result
    from (
        select (a.created_at at time zone p_time_zone)::date as day, count(*) as n
        from public.ledger_activity a
        where a.ledger_id = p_ledger_id
          and (p_actor_user_id is null or a.actor_user_id = p_actor_user_id)
          and (
              p_target_type is null
              or exists (
                  select 1 from public.ledger_activity_target t
                  where t.activity_id = a.id
                    and public.ledger_activity_filter_group(t.target_type) = p_target_type
              )
          )
        group by 1
    ) days;

    return v_result;
end;
$$;


ALTER FUNCTION "public"."load_ledger_activity_day_counts"("p_ledger_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_time_zone" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_merchant_entry_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    with picked as (
        select r.id, r.transaction_at, r.created_at
        from public.transaction_record r
        where r.ledger_id = p_ledger_id and r.merchant_id = p_merchant_id
          and r.status = 'active'
          and public.current_user_is_active_ledger_member(p_ledger_id)
          and public.entry_habit_tier(r.id, r.created_by) = 1
        order by r.transaction_at desc, r.created_at desc, r.id desc
        limit greatest(p_limit, 0)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'payments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'accountId', p.account_id, 'currency', a.currency, 'isArchived', a.is_archived
            ) order by p.sort_order, p.id), '[]'::jsonb)
            from public.transaction_payment p
            join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
        ),
        'items', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'categoryId', i.category_id, 'amount', i.amount::text
            ) order by i.sort_order, i.id), '[]'::jsonb)
            from public.transaction_item i
            join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
              and c.parent_id is not null and not c.is_archived
        )
    ) order by r.transaction_at desc, r.created_at desc, r.id desc), '[]'::jsonb)
    from picked r;
$$;


ALTER FUNCTION "public"."load_merchant_entry_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_merchant_item_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) RETURNS TABLE("note" "text", "category_id" "uuid")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."load_merchant_item_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_merchant_repeat_records"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_months" integer, "p_limit" integer) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    with picked as (
        select r.id, r.transaction_at, r.created_at
        from public.transaction_record r
        where r.ledger_id = p_ledger_id and r.merchant_id = p_merchant_id
          and r.status = 'active' and r.type = 'normal'
          and r.transaction_at >= now() - make_interval(months => greatest(p_months, 1))
          and public.current_user_is_active_ledger_member(p_ledger_id)
          and public.entry_habit_tier(r.id, r.created_by) = 1
          -- 含收入明细（退款、报销等）或没有分类的记录不算。
          and exists (
            select 1 from public.transaction_item i
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
          )
          and not exists (
            select 1 from public.transaction_item i
            left join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
              and (c.id is null or c.type <> 'expense')
          )
        order by r.transaction_at desc, r.created_at desc, r.id desc
        limit greatest(p_limit, 0)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'transactionAt', r.transaction_at,
        'amount', (
            select trim_scale(coalesce(sum(p.amount), 0))::text
            from public.transaction_payment p
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
        ),
        'currency', coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = p_ledger_id and p.transaction_record_id = r.id
            order by p.sort_order, p.id
            limit 1
        ), (select l.base_currency from public.ledger l where l.id = p_ledger_id)),
        'items', (
            select jsonb_agg(jsonb_build_object(
                'categoryId', i.category_id,
                'categoryName', c.name,
                'categoryIconName', c.icon_name,
                'parentCategoryName', pc.name,
                'note', nullif(trim(i.note), '')
            ) order by i.sort_order, i.id)
            from public.transaction_item i
            join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
            left join public.category pc on pc.id = c.parent_id and pc.ledger_id = c.ledger_id
            where i.ledger_id = p_ledger_id and i.transaction_record_id = r.id
        )
    ) order by r.transaction_at desc, r.created_at desc, r.id desc), '[]'::jsonb)
    from picked r;
$$;


ALTER FUNCTION "public"."load_merchant_repeat_records"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_months" integer, "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_transaction_group_summaries_with_special_status"("p_ledger_id" "uuid", "p_group_by" "text", "p_date_start" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_date_end" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_record_type" "text" DEFAULT 'all'::"text", "p_merchant_id" "uuid" DEFAULT NULL::"uuid", "p_account_id" "uuid" DEFAULT NULL::"uuid", "p_parent_category_id" "uuid" DEFAULT NULL::"uuid", "p_category_id" "uuid" DEFAULT NULL::"uuid", "p_member_id" "uuid" DEFAULT NULL::"uuid", "p_special_statuses" "text"[] DEFAULT NULL::"text"[], "p_offset" integer DEFAULT 0, "p_limit" integer DEFAULT 20, "p_holder_id" "text" DEFAULT NULL::"text", "p_query" "text" DEFAULT NULL::"text") RETURNS TABLE("group_id" "text", "group_key" "text", "group_label" "text", "income" numeric, "expense" numeric, "balance" numeric, "transaction_count" integer, "latest_transaction_at" timestamp with time zone, "shared_payment_record_count" integer, "shared_payment_record_total_amount" numeric, "group_currency" "text", "missing_rate_count" integer)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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
            ), null)
            when 'account' then coalesce((
                select a.name
                from public.account a
                where a.id::text = g.key
                  and a.ledger_id = p_ledger_id
            ), null)
            when 'parentCategory' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), null)
            when 'category' then coalesce((
                select c.name
                from public.category c
                where c.id::text = g.key
                  and c.ledger_id = p_ledger_id
            ), null)
            when 'member' then member_label.name
            -- 占位成员与正式成员一样显示名称。
            when 'holder' then case
                when g.key = 'none' then null
                else coalesce(
                    member_label.name,
                    (
                        select p.display_name
                        from public.ledger_placeholder_member p
                        where p.id::text = g.key
                          and p.ledger_id = p_ledger_id
                    )
                )
            end
            else null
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


ALTER FUNCTION "public"."load_transaction_group_summaries_with_special_status"("p_ledger_id" "uuid", "p_group_by" "text", "p_date_start" timestamp with time zone, "p_date_end" timestamp with time zone, "p_record_type" "text", "p_merchant_id" "uuid", "p_account_id" "uuid", "p_parent_category_id" "uuid", "p_category_id" "uuid", "p_member_id" "uuid", "p_special_statuses" "text"[], "p_offset" integer, "p_limit" integer, "p_holder_id" "text", "p_query" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."load_transaction_offset_entry"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_kind" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
  source public.transaction_record%rowtype;
  preferred_merchant uuid;
  source_account uuid;
  source_currency text;
  source_account_archived boolean;
  candidates jsonb;
begin
  if p_kind not in ('refund', 'reimbursement') or p_kind is null or not exists (
    select 1 from public.ledger_member lm join public.app_user u on u.id = lm.user_id
    join public.ledger ledger on ledger.id = lm.ledger_id and not ledger.is_archived and ledger.setup_status = 'completed' and ledger.transaction_item_special_status_enabled
    where lm.ledger_id = p_ledger_id and lm.user_id = auth.uid()
      and lm.status = 'active' and u.status = 'active' and lm.role in ('owner', 'admin', 'member')
  ) then return null; end if;
  select * into source from public.transaction_record
    where ledger_id = p_ledger_id and id = p_record_id and status = 'active' and type = 'normal';
  if not found then return null; end if;
  -- 与编辑页一致，普通记录按原始收支净额判断展示类型。
  if coalesce((select sum(case when c.type = 'expense' then i.amount else -i.amount end)
    from public.transaction_item i join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id
    where i.ledger_id = p_ledger_id and i.transaction_record_id = p_record_id), 0) <= 0
    then return null; end if;
  if p_kind = 'reimbursement' and not exists (
    select 1 from public.transaction_item i where i.ledger_id = p_ledger_id
      and i.transaction_record_id = p_record_id and i.special_status = 'pending_reimbursement'
  ) then return null; end if;

  select p.account_id, a.currency, a.is_archived into source_account, source_currency, source_account_archived
    from public.transaction_payment p join public.account a on a.id = p.account_id and a.ledger_id = p.ledger_id
    where p.ledger_id = p_ledger_id and p.transaction_record_id = p_record_id order by p.sort_order, p.id limit 1;
  if source_account is null then return null; end if;

  -- 先用原商家索引定位关联历史，首次报销才聚合账本的报销关联。
  -- 关联历史只看自己亲手记的；其他成员的和导入的都不算。
  select h.merchant_id into preferred_merchant
    from public.transaction_offset_merchant_history(p_ledger_id, p_kind, source.merchant_id) h
    where h.habit_tier = 1
    group by h.merchant_id
    order by count(*) desc, max(h.transaction_at) desc, h.merchant_id limit 1;
  if preferred_merchant is null and p_kind = 'reimbursement' then
    select h.merchant_id into preferred_merchant
      from public.transaction_offset_merchant_history(p_ledger_id, p_kind) h
      where h.habit_tier = 1
      group by h.merchant_id
      order by count(*) desc, max(h.transaction_at) desc, h.merchant_id limit 1;
  end if;
  if preferred_merchant is null and p_kind = 'refund' then
    -- 原商家已归档时不能作为新记账商家；交由用户手动选择。
    select m.id into preferred_merchant from public.merchant m
      where m.id = source.merchant_id and m.ledger_id = p_ledger_id and not m.is_archived;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'transactionRecordId', source.id, 'transactionAt', source.transaction_at,
    'merchantId', source.merchant_id, 'merchantName', m.name, 'merchantIconUrl', m.icon_url,
    'accountId', source_account, 'accountCurrency', source_currency, 'accountName', a.name,
    'categoryName', c.name, 'parentCategoryName', pc.name,
    'amount', trim_scale(i.amount)::text, 'refundedAmount', trim_scale(i.refunded_amount)::text,
    'reimbursementAmount', trim_scale(i.reimbursement_amount)::text,
    'remainingRefundableAmount', trim_scale(i.remaining_offset_amount)::text,
    'manuallySettled', i.manually_settled, 'isSettled', i.is_settled,
    'note', coalesce(nullif(trim(i.note), ''), source.note)
  ) order by i.sort_order, i.id), '[]'::jsonb) into candidates
  from public.transaction_item_with_refund_and_manual_settlement i
  join public.category c on c.id = i.category_id and c.ledger_id = i.ledger_id and c.type = 'expense'
  left join public.category pc on pc.id = c.parent_id and pc.ledger_id = i.ledger_id
  left join public.merchant m on m.id = source.merchant_id and m.ledger_id = p_ledger_id
  join public.account a on a.id = source_account and a.ledger_id = p_ledger_id
  where i.ledger_id = p_ledger_id and i.transaction_record_id = p_record_id
    and (p_kind = 'refund' or i.special_status in ('pending_reimbursement', 'reimbursed', 'reimbursement_surplus'));
  return jsonb_build_object(
    'entry', jsonb_build_object('kind', p_kind, 'merchantId', preferred_merchant,
      'accountId', case when source_account_archived then '' else source_account::text end, 'candidates', candidates),
    'merchantHistory', public.load_merchant_entry_history(p_ledger_id, preferred_merchant, 20)
  );
end;
$$;


ALTER FUNCTION "public"."load_transaction_offset_entry"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_kind" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."lock_account_holder_placeholders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_placeholder_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_old_placeholder_id uuid;
    v_placeholder public.ledger_placeholder_member;
begin
    perform public.lock_ledger_placeholder_management(p_ledger_id);
    select h.placeholder_id into v_old_placeholder_id from public.account_holder h
    where h.account_id = p_account_id and h.ledger_id = p_ledger_id;
    perform 1 from public.ledger_placeholder_member
    where ledger_id = p_ledger_id and id in (v_old_placeholder_id, p_placeholder_id)
    order by id for update;
    if p_placeholder_id is not null then
        select * into v_placeholder from public.ledger_placeholder_member
        where id = p_placeholder_id and ledger_id = p_ledger_id;
        if not found then
            raise exception 'placeholder_not_found' using errcode = '22023', detail = 'placeholder_not_found';
        end if;
        if v_placeholder.claimed_by is not null then
            raise exception 'placeholder_already_claimed' using errcode = '23514', detail = 'placeholder_already_claimed';
        end if;
    end if;
    return v_old_placeholder_id;
end;
$$;


ALTER FUNCTION "public"."lock_account_holder_placeholders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_placeholder_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."lock_current_user_setup_ledger"("p_ledger_id" "uuid") RETURNS "public"."ledger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_ledger public.ledger;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    select l.*
      into v_ledger
      from public.ledger l
     where l.id = p_ledger_id
       and l.is_archived = false
     for update;

    if not found
       or v_ledger.owner_user_id <> v_user_id
       or not public.current_user_has_ledger_role(p_ledger_id, array['owner']::text[]) then
        raise exception 'ledger_setup_not_found'
            using errcode = 'P0002', detail = 'ledger_setup_not_found';
    end if;

    if v_ledger.setup_status <> 'in_progress' then
        raise exception 'ledger_setup_not_in_progress'
            using errcode = '55000', detail = 'ledger_setup_not_in_progress';
    end if;

    return v_ledger;
end;
$$;


ALTER FUNCTION "public"."lock_current_user_setup_ledger"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."lock_ledger_placeholder_management"("p_ledger_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if auth.uid() is null then
        raise exception 'auth_required' using errcode = '42501', detail = 'auth_required';
    end if;
    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501', detail = 'permission_denied';
    end if;
    perform 1 from public.ledger where id = p_ledger_id and not is_archived for update;
    if not found or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied' using errcode = '42501', detail = 'permission_denied';
    end if;
end;
$$;


ALTER FUNCTION "public"."lock_ledger_placeholder_management"("p_ledger_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_transaction_record_api_token"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_via_token boolean := nullif(auth.jwt() ->> 'api_token_id', '') is not null;
begin
    if tg_op = 'INSERT' then
        new.created_via_api_token := v_via_token;
        new.updated_via_api_token := v_via_token;
        return new;
    end if;

    new.created_via_api_token := old.created_via_api_token;
    if v_via_token then
        new.updated_via_api_token := true;
    elsif auth.uid() is not null and new.updated_by is not distinct from auth.uid() then
        new.updated_via_api_token := false;
    else
        -- 系统任务或不改修改人的派生更新：保持原样。
        new.updated_via_api_token := old.updated_via_api_token;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."mark_transaction_record_api_token"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."merge_categories"("p_ledger_id" "uuid", "p_keep_category_id" "uuid", "p_remove_category_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."merge_categories"("p_ledger_id" "uuid", "p_keep_category_id" "uuid", "p_remove_category_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."merge_categories"("p_ledger_id" "uuid", "p_keep_category_id" "uuid", "p_remove_category_id" "uuid") IS '同事务合并两个小分类：有效记录明细改到保留方，被合并方归档。';



CREATE OR REPLACE FUNCTION "public"."merge_merchant_into_preset"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_payload" "jsonb", "p_name" "text") RETURNS boolean
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."merge_merchant_into_preset"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_payload" "jsonb", "p_name" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."merge_merchant_into_preset"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_payload" "jsonb", "p_name" "text") IS '同事务按预设添加商家并把已有商家合并过去（#1250）。';



CREATE OR REPLACE FUNCTION "public"."merge_merchants"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_target_merchant_id" "uuid", "p_name" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."merge_merchants"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_target_merchant_id" "uuid", "p_name" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."merge_merchants"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_target_merchant_id" "uuid", "p_name" "text") IS '同事务合并两个商家：有效记录改到目标商家，没选中的名称与别名存为目标商家别名，被合并商家归档。';



CREATE OR REPLACE FUNCTION "public"."move_category_to_parent"("p_ledger_id" "uuid", "p_category_id" "uuid", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."move_category_to_parent"("p_ledger_id" "uuid", "p_category_id" "uuid", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."move_category_to_parent"("p_ledger_id" "uuid", "p_category_id" "uuid", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) IS '同事务把小分类移到同类型的其他大分类下，并保存目标大分类下的小分类排序。';



CREATE OR REPLACE FUNCTION "public"."normalize_ledger_placeholder_name"("p_display_name" "text") RETURNS "text"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_name text := btrim(p_display_name);
begin
    if v_name is null or v_name = '' then
        raise exception 'placeholder_name_invalid'
            using errcode = '22023', detail = 'placeholder_name_invalid';
    end if;
    return v_name;
end;
$$;


ALTER FUNCTION "public"."normalize_ledger_placeholder_name"("p_display_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_transaction_record_type_for_compat"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.type in ('expense', 'income', 'refund', 'reimbursement') then
        new.type := 'normal';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."normalize_transaction_record_type_for_compat"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_account_currency_change_with_transactions"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    -- 判定与更新在同一事务内。FOR UPDATE 与记账写明细 / 付款明细时外键检查取得的
    -- KEY SHARE 冲突：进行中的记账提交后才继续判定，避免「检查时没有交易、
    -- 更新前刚好有人记账」。update_account_with_holders 已先持有该锁，这里不会再等待。
    perform 1 from public.account where id = new.id for update;

    if public.account_has_transactions(new.ledger_id, new.id) then
        raise exception 'account_currency_locked'
            using errcode = '22023', detail = 'account_currency_locked';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_account_currency_change_with_transactions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_direct_account_balance_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if old.current_balance is distinct from new.current_balance then
        if current_setting('app.allow_account_balance_update', true) is distinct from 'true' then
            raise exception '不允许直接修改账户当前余额，请通过受控余额更新流程处理';
        end if;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_direct_account_balance_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_disable_multi_account_payment_with_records"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.multi_account_payment_enabled = false
       and old.multi_account_payment_enabled = true
       and exists (
           select 1
           from public.transaction_payment p
           join public.transaction_record tr
             on tr.id = p.transaction_record_id
            and tr.ledger_id = p.ledger_id
           where p.ledger_id = new.id
             and tr.status = 'active'
           group by p.transaction_record_id
           having count(*) >= 2
       ) then
        raise exception 'multi_account_payment_has_records'
            using errcode = '55006', detail = 'multi_account_payment_has_records';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_disable_multi_account_payment_with_records"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_disable_special_status_with_active_items"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.transaction_item_special_status_enabled = false
       and old.transaction_item_special_status_enabled = true
       and (
           exists (
               select 1
               from public.transaction_item_refund_link link
               join public.transaction_item refunded_item
                 on refunded_item.id = link.refunded_item_id
                and refunded_item.ledger_id = link.ledger_id
               join public.transaction_record refunded_record
                 on refunded_record.id = refunded_item.transaction_record_id
                and refunded_record.ledger_id = refunded_item.ledger_id
               join public.transaction_item refund_income
                 on refund_income.id = link.refund_income_item_id
                and refund_income.ledger_id = link.ledger_id
               join public.transaction_record refund_record
                 on refund_record.id = refund_income.transaction_record_id
                and refund_record.ledger_id = refund_income.ledger_id
               where link.ledger_id = new.id
                 and refunded_record.status = 'active'
                 and refund_record.status = 'active'
           )
           or exists (
               select 1
               from public.transaction_item_reimbursement_link link
               join public.transaction_item target_item
                 on target_item.id = link.target_expense_item_id
                and target_item.ledger_id = link.ledger_id
               join public.transaction_record target_record
                 on target_record.id = target_item.transaction_record_id
                and target_record.ledger_id = target_item.ledger_id
               join public.transaction_item reimbursement_income
                 on reimbursement_income.id = link.reimbursement_income_item_id
                and reimbursement_income.ledger_id = link.ledger_id
               join public.transaction_record reimbursement_record
                 on reimbursement_record.id = reimbursement_income.transaction_record_id
                and reimbursement_record.ledger_id = reimbursement_income.ledger_id
               where link.ledger_id = new.id
                 and target_record.status = 'active'
                 and reimbursement_record.status = 'active'
           )
           or exists (
               select 1
               from public.transaction_item ti
               join public.transaction_record tr
                 on tr.id = ti.transaction_record_id
                and tr.ledger_id = ti.ledger_id
               where ti.ledger_id = new.id
                 and ti.special_status in (
                     'pending_reimbursement',
                     'reimbursed',
                     'reimbursement_surplus'
                 )
                 and tr.status = 'active'
           )
       ) then
        raise exception 'special_status_has_active_items'
            using errcode = '55006', detail = 'special_status_has_active_items';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_disable_special_status_with_active_items"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_ledger_member_display_setting_identity_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if old.ledger_id <> new.ledger_id then
        raise exception '不允许修改成员显示色所属账本';
    end if;

    if old.user_id <> new.user_id then
        raise exception '不允许修改成员显示色所属用户';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_ledger_member_display_setting_identity_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_ledger_member_identity_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if old.id <> new.id then
        raise exception '不允许修改账本成员 id';
    end if;

    if old.ledger_id <> new.ledger_id then
        raise exception '不允许修改账本成员所属账本';
    end if;

    if old.user_id <> new.user_id then
        raise exception '不允许修改账本成员用户';
    end if;

    if old.role <> new.role
       and coalesce(current_setting('app.allow_ledger_member_role_change', true), '') <> 'on' then
        raise exception '不允许直接修改账本成员角色';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_ledger_member_identity_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_linked_transaction_void"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if old.status = 'active'
       and new.status = 'deleted'
       and exists (
           select 1
           from public.transaction_item ti
           where ti.transaction_record_id = old.id
             and ti.ledger_id = old.ledger_id
             and (
                 exists (
                     select 1
                     from public.transaction_item_reimbursement_link link
                     where link.ledger_id = ti.ledger_id
                       and (
                           link.target_expense_item_id = ti.id
                           or link.reimbursement_income_item_id = ti.id
                       )
                 )
                 or exists (
                     select 1
                     from public.transaction_item_refund_link link
                     where link.ledger_id = ti.ledger_id
                       and (
                           link.refunded_item_id = ti.id
                           or link.refund_income_item_id = ti.id
                       )
                 )
             )
       ) then
        raise exception 'linked_transaction_edit_forbidden'
            using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_linked_transaction_void"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_merchant_alias_identity_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if old.id <> new.id then
        raise exception '不允许修改商家别名 id';
    end if;

    if old.merchant_id <> new.merchant_id then
        raise exception '不允许修改商家别名所属商家';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_merchant_alias_identity_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_used_category_type_change"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if old.type is distinct from new.type
       and exists (
           select 1
           from public.transaction_item ti
           where ti.ledger_id = old.ledger_id
             and ti.category_id = old.id
           limit 1
       ) then
        raise exception 'category_type_locked' using errcode = '23514';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."prevent_used_category_type_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."purge_deleted_ledger_data"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_cutoff timestamptz := now() - make_interval(days => public.ledger_activity_undo_days());
    v_row record;
    v_deleted boolean;
    v_records integer := 0;
    v_aliases integer := 0;
    v_merchants integer := 0;
    v_tags integer := 0;
    v_categories integer := 0;
    v_accounts integer := 0;
    v_failed integer := 0;
begin
    perform set_config('kuranote.purge_deleted_flow', 'on', true);

    -- 1. 删除满 7 天的记录。
    for v_row in
        select r.id, r.ledger_id
        from public.transaction_record r
        where r.status = 'deleted'
          and r.deleted_at < v_cutoff
          and not exists (
              select 1
              from public.transaction_item ti
              where ti.transaction_record_id = r.id
                and (
                    exists (select 1 from public.transaction_item_refund_link l
                            where ti.id in (l.refunded_item_id, l.refund_income_item_id))
                    or exists (select 1 from public.transaction_item_reimbursement_link l
                               where ti.id in (l.target_expense_item_id, l.reimbursement_income_item_id))
                )
          )
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.transaction_payment where transaction_record_id = v_row.id;
            delete from public.transaction_item where transaction_record_id = v_row.id;
            delete from public.transaction_record where id = v_row.id;
            v_records := v_records + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 2. 删除满 7 天的别名（商家本身还在用的）。
    for v_row in
        select ma.id, m.ledger_id
        from public.merchant_alias ma
        join public.merchant m on m.id = ma.merchant_id
        where ma.is_archived
          and ma.archived_at < v_cutoff
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.merchant_alias where id = v_row.id;
            v_aliases := v_aliases + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 3. 商家：没有记录、定期记账、可撤回的操作用到。别名与分类关联一起删。
    for v_row in
        select m.id, m.ledger_id
        from public.merchant m
        where m.is_archived
          and m.archived_at < v_cutoff
          and not exists (select 1 from public.transaction_record r where r.merchant_id = m.id)
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
           or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id)
           or exists (
               select 1 from public.merchant_alias ma
               where ma.merchant_id = v_row.id
                 and public.ledger_id_in_undoable_activity(v_row.ledger_id, ma.id)
           ) then
            continue;
        end if;
        begin
            delete from public.merchant_alias where merchant_id = v_row.id;
            delete from public.merchant where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'merchant' and target_id = v_row.id;
            v_merchants := v_merchants + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 4. 商家分类：删除时已去掉与商家的关联。
    for v_row in
        select mt.id, mt.ledger_id
        from public.merchant_tags mt
        where mt.is_archived
          and mt.archived_at < v_cutoff
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.merchant_tags where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'merchant_tag' and target_id = v_row.id;
            v_tags := v_tags + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    -- 5. 分类：先删小分类，大分类等下面的小分类都删掉后再删。
    loop
        v_deleted := false;
        for v_row in
            select c.id, c.ledger_id
            from public.category c
            where c.is_archived
              and c.archived_at < v_cutoff
              and not exists (select 1 from public.category child where child.parent_id = c.id)
              and not exists (select 1 from public.transaction_item ti where ti.category_id = c.id)
              and not exists (select 1 from public.budget b where b.category_id = c.id)
        loop
            if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
               or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id) then
                continue;
            end if;
            begin
                delete from public.category where id = v_row.id;
                delete from public.ledger_entity_activity_state
                where target_type = 'category' and target_id = v_row.id;
                v_categories := v_categories + 1;
                v_deleted := true;
            exception when others then
                v_failed := v_failed + 1;
            end;
        end loop;
        exit when not v_deleted;
    end loop;

    -- 6. 账户：没有记录、定期记账、可撤回的操作用到。持有人是账户自身的设定，一起删。
    for v_row in
        select a.id, a.ledger_id
        from public.account a
        where a.is_archived
          and a.archived_at < v_cutoff
          and not exists (select 1 from public.transaction_item ti where ti.account_id = a.id)
          and not exists (select 1 from public.transaction_payment p where p.account_id = a.id)
    loop
        if public.ledger_id_in_undoable_activity(v_row.ledger_id, v_row.id)
           or public.ledger_id_in_recurring_entry(v_row.ledger_id, v_row.id) then
            continue;
        end if;
        begin
            delete from public.account_holder where account_id = v_row.id;
            delete from public.account where id = v_row.id;
            delete from public.ledger_entity_activity_state
            where target_type = 'account' and target_id = v_row.id;
            v_accounts := v_accounts + 1;
        exception when others then
            v_failed := v_failed + 1;
        end;
    end loop;

    return jsonb_build_object(
        'records', v_records,
        'aliases', v_aliases,
        'merchants', v_merchants,
        'merchantTags', v_tags,
        'categories', v_categories,
        'accounts', v_accounts,
        'failed', v_failed
    );
end;
$$;


ALTER FUNCTION "public"."purge_deleted_ledger_data"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_refund_link_target_status"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if tg_op in ('DELETE', 'UPDATE') and old.refund_amount > 0 then
        perform public.recalculate_transaction_item_settlement_status(
            old.ledger_id,
            old.refunded_item_id
        );
    end if;

    if tg_op in ('INSERT', 'UPDATE')
       and new.refund_amount > 0
       and (
           tg_op = 'INSERT'
           or new.ledger_id is distinct from old.ledger_id
           or new.refunded_item_id is distinct from old.refunded_item_id
           or new.refund_amount is distinct from old.refund_amount
           or new.refund_income_item_id is distinct from old.refund_income_item_id
       ) then
        perform public.recalculate_transaction_item_settlement_status(
            new.ledger_id,
            new.refunded_item_id
        );
    end if;

    return coalesce(new, old);
end;
$$;


ALTER FUNCTION "public"."recalculate_refund_link_target_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_reimbursement_link_target_status"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if tg_op in ('DELETE', 'UPDATE') and old.reimbursement_amount > 0 then
        perform public.recalculate_transaction_item_settlement_status(
            old.ledger_id,
            old.target_expense_item_id
        );
    end if;

    if tg_op in ('INSERT', 'UPDATE')
       and new.reimbursement_amount > 0
       and (
           tg_op = 'INSERT'
           or new.ledger_id is distinct from old.ledger_id
           or new.target_expense_item_id is distinct from old.target_expense_item_id
           or new.reimbursement_amount is distinct from old.reimbursement_amount
           or new.reimbursement_income_item_id is distinct from
              old.reimbursement_income_item_id
       ) then
        perform public.recalculate_transaction_item_settlement_status(
            new.ledger_id,
            new.target_expense_item_id
        );
    end if;

    return coalesce(new, old);
end;
$$;


ALTER FUNCTION "public"."recalculate_reimbursement_link_target_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_targets_for_income_status_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_target record;
begin
    if new.status is not distinct from old.status then
        return new;
    end if;

    for v_target in
        select link.ledger_id, link.refunded_item_id as target_item_id
        from public.transaction_item income_item
        join public.transaction_item_refund_link link
          on link.ledger_id = income_item.ledger_id
         and link.refund_income_item_id = income_item.id
        where income_item.ledger_id = new.ledger_id
          and income_item.transaction_record_id = new.id
        union
        select link.ledger_id, link.target_expense_item_id
        from public.transaction_item income_item
        join public.transaction_item_reimbursement_link link
          on link.ledger_id = income_item.ledger_id
         and link.reimbursement_income_item_id = income_item.id
        where income_item.ledger_id = new.ledger_id
          and income_item.transaction_record_id = new.id
    loop
        perform public.recalculate_transaction_item_settlement_status(
            v_target.ledger_id,
            v_target.target_item_id
        );
    end loop;

    return new;
end;
$$;


ALTER FUNCTION "public"."recalculate_targets_for_income_status_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_transaction_item_settlement_status"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_current_status public.transaction_item_special_status;
    v_amount numeric;
    v_manually_settled boolean;
    v_previous_income_link_edit_flow text := current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow text := current_setting('kuranote.reimbursement_link_flow', true);
    v_remaining_amount numeric;
begin
    perform 1 from public.ledger where id = p_ledger_id for update;

    select special_status, amount, manually_settled
    into v_current_status, v_amount, v_manually_settled
    from public.transaction_item
    where ledger_id = p_ledger_id and id = p_target_expense_item_id
    for update;

    if not found then return; end if;

    -- 普通退款、无特殊状态的未标记明细不需要重复执行抵消查询。
    if v_current_status is not null or v_manually_settled then
        v_remaining_amount := public.calculate_transaction_item_remaining_offset_amount(
            p_ledger_id, p_target_expense_item_id
        );
        v_manually_settled := v_manually_settled
            and coalesce(v_remaining_amount > 0 and v_remaining_amount < v_amount, false);

        if v_current_status is not null then
            v_current_status := case
                when v_manually_settled or v_remaining_amount <= 0 then 'reimbursed'
                else 'pending_reimbursement'
            end;
        end if;
    end if;

    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);

    update public.transaction_item
    set manually_settled = v_manually_settled,
        special_status = v_current_status,
        updated_at = now()
    where ledger_id = p_ledger_id and id = p_target_expense_item_id;

    perform set_config('kuranote.reimbursement_link_flow', coalesce(v_previous_reimbursement_link_flow, 'off'), true);
    perform set_config('kuranote.income_link_edit_flow', coalesce(v_previous_income_link_edit_flow, 'off'), true);
end;
$$;


ALTER FUNCTION "public"."recalculate_transaction_item_settlement_status"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_account_initial_balance"("p_account_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_account public.account;
    v_record_id uuid;
begin
    select * into strict v_account from public.account where id = p_account_id;
    if v_account.initial_balance = 0 then
        return;
    end if;

    insert into public.transaction_record (
        ledger_id, type, transaction_at, note, created_by, updated_by
    ) values (
        v_account.ledger_id, 'balance_adjustment', v_account.created_at,
        '初始余额', v_account.created_by, v_account.created_by
    ) returning id into v_record_id;

    insert into public.transaction_item (
        ledger_id, transaction_record_id, account_id, amount, balance_delta,
        created_by, updated_by
    ) values (
        v_account.ledger_id, v_record_id, v_account.id,
        abs(v_account.initial_balance), v_account.initial_balance,
        v_account.created_by, v_account.created_by
    );
end;
$$;


ALTER FUNCTION "public"."record_account_initial_balance"("p_account_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_import_job_unit_source"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if new.transaction_record_id is null
       or new.transaction_record_id is not distinct from old.transaction_record_id then
        return null;
    end if;
    -- 记录必须属于导入任务所在的账本。
    insert into public.transaction_record_import_source (transaction_record_id, ledger_id, source)
    select r.id, r.ledger_id, job.source
    from public.import_job job
    join public.transaction_record r on r.id = new.transaction_record_id and r.ledger_id = job.ledger_id
    where job.id = new.job_id
    on conflict (transaction_record_id) do nothing;
    return null;
end;
$$;


ALTER FUNCTION "public"."record_import_job_unit_source"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refresh_account_name_scope"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if tg_table_name = 'account' then
        perform public.sync_account_name_scope(new.id);
    else
        if tg_op <> 'INSERT' then
            perform public.sync_account_name_scope(old.account_id);
        end if;
        if tg_op <> 'DELETE' then
            perform public.sync_account_name_scope(new.account_id);
        end if;
    end if;
    return null;
end;
$$;


ALTER FUNCTION "public"."refresh_account_name_scope"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."register_client_request"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_request_id uuid := public.current_client_request_id();
    v_existing_transaction_id bigint;
begin
    if v_request_id is null then
        return null;
    end if;

    insert into public.client_request (request_id, ledger_id, user_id, transaction_record_id)
    values (v_request_id, new.ledger_id, auth.uid(), new.id)
    on conflict (request_id) do nothing;

    if not found then
        select transaction_id into v_existing_transaction_id
        from public.client_request
        where request_id = v_request_id;
        -- 同一事务里写多条记录（转账、关联编辑等）时只登记第一条。
        if v_existing_transaction_id is distinct from txid_current() then
            raise exception using errcode = '23505', message = 'client_request_already_applied';
        end if;
    end if;
    return null;
end;
$$;


ALTER FUNCTION "public"."register_client_request"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rename_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid", "p_display_name" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_placeholder public.ledger_placeholder_member;
    v_name text;
    v_constraint text;
begin
    perform public.lock_ledger_placeholder_management(p_ledger_id);
    select * into v_placeholder from public.ledger_placeholder_member
    where id = p_placeholder_id and ledger_id = p_ledger_id for update;
    if not found then
        raise exception 'placeholder_not_found' using errcode = '22023', detail = 'placeholder_not_found';
    end if;
    if v_placeholder.claimed_by is not null then
        raise exception 'placeholder_already_claimed' using errcode = '23514', detail = 'placeholder_already_claimed';
    end if;
    v_name := public.normalize_ledger_placeholder_name(p_display_name);
    if v_name collate "C" <> v_placeholder.display_name collate "C"
       and public.ledger_active_member_display_name_exists(p_ledger_id, v_name) then
        raise exception 'placeholder_name_member_conflict'
            using errcode = '23505', detail = 'placeholder_name_member_conflict';
    end if;
    update public.ledger_placeholder_member
    set display_name = v_name
    where id = p_placeholder_id;
    return p_placeholder_id;
exception when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'ledger_placeholder_member_unclaimed_name_unique' then
        raise exception 'placeholder_name_conflict'
            using errcode = '23505', detail = 'placeholder_name_conflict';
    end if;
    raise;
end;
$$;


ALTER FUNCTION "public"."rename_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid", "p_display_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_categories"("p_ledger_id" "uuid", "p_type" "text", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."reorder_categories"("p_ledger_id" "uuid", "p_type" "text", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reorder_categories"("p_ledger_id" "uuid", "p_type" "text", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) IS '在单一事务内校验完整同级分类集合并按提交顺序批量更新 sort_order。';



CREATE OR REPLACE FUNCTION "public"."reorder_merchant_tags"("p_ledger_id" "uuid", "p_tag_ids" "uuid"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_tag_count integer;
    v_distinct_count integer;
    v_active_ids uuid[];
    v_submitted_ids uuid[];
    v_updated_count integer;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    v_tag_count := coalesce(cardinality(p_tag_ids), 0);
    if p_ledger_id is null or v_tag_count < 1 or v_tag_count > 200 then
        raise exception 'merchant_tag_order_invalid'
            using errcode = '22023', detail = 'merchant_tag_order_invalid';
    end if;

    if exists (
        select 1 from unnest(p_tag_ids) submitted(tag_id)
        where submitted.tag_id is null
    ) then
        raise exception 'merchant_tag_order_invalid'
            using errcode = '22023', detail = 'merchant_tag_order_invalid';
    end if;

    select count(distinct submitted.tag_id)
      into v_distinct_count
      from unnest(p_tag_ids) submitted(tag_id);

    if v_distinct_count <> v_tag_count then
        raise exception 'merchant_tag_order_invalid'
            using errcode = '22023', detail = 'merchant_tag_order_invalid';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    perform pg_advisory_xact_lock(hashtext(p_ledger_id::text));

    if not exists (
        select 1 from public.ledger l
        where l.id = p_ledger_id and l.is_archived = false
    ) then
        raise exception 'ledger_not_found'
            using errcode = 'P0002', detail = 'ledger_not_found';
    end if;

    select coalesce(array_agg(locked_tag.id order by locked_tag.id), '{}'::uuid[])
      into v_active_ids
      from (
          select mt.id
          from public.merchant_tags mt
          where mt.ledger_id = p_ledger_id
            and mt.is_archived = false
          order by mt.id
          for update
      ) locked_tag;

    select coalesce(array_agg(submitted.tag_id order by submitted.tag_id), '{}'::uuid[])
      into v_submitted_ids
      from unnest(p_tag_ids) submitted(tag_id);

    if v_submitted_ids is distinct from v_active_ids then
        raise exception 'merchant_tag_set_invalid'
            using errcode = '22023', detail = 'merchant_tag_set_invalid';
    end if;

    with submitted_order as (
        select submitted.tag_id, submitted.position
        from unnest(p_tag_ids) with ordinality submitted(tag_id, position)
    )
    update public.merchant_tags mt
       set sort_order = (submitted_order.position - 1)::integer
      from submitted_order
     where mt.id = submitted_order.tag_id
       and mt.ledger_id = p_ledger_id
       and mt.is_archived = false;

    get diagnostics v_updated_count = row_count;
    if v_updated_count <> v_tag_count then
        raise exception 'merchant_tag_write_failed'
            using errcode = 'P0001', detail = 'merchant_tag_write_failed';
    end if;

    return v_updated_count;
end;
$$;


ALTER FUNCTION "public"."reorder_merchant_tags"("p_ledger_id" "uuid", "p_tag_ids" "uuid"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reorder_merchant_tags"("p_ledger_id" "uuid", "p_tag_ids" "uuid"[]) IS '在单一事务内校验完整未归档商家标签集合并按提交顺序批量更新 sort_order。';



CREATE OR REPLACE FUNCTION "public"."reorder_merchants"("p_ledger_id" "uuid", "p_merchant_ids" "uuid"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_merchant_count integer;
    v_distinct_count integer;
    v_active_ids uuid[];
    v_submitted_ids uuid[];
    v_updated_count integer;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    v_merchant_count := coalesce(cardinality(p_merchant_ids), 0);
    if p_ledger_id is null or v_merchant_count < 1 or v_merchant_count > 200 then
        raise exception 'merchant_order_invalid'
            using errcode = '22023', detail = 'merchant_order_invalid';
    end if;

    if exists (
        select 1 from unnest(p_merchant_ids) submitted(merchant_id)
        where submitted.merchant_id is null
    ) then
        raise exception 'merchant_order_invalid'
            using errcode = '22023', detail = 'merchant_order_invalid';
    end if;

    select count(distinct submitted.merchant_id)
      into v_distinct_count
      from unnest(p_merchant_ids) submitted(merchant_id);

    if v_distinct_count <> v_merchant_count then
        raise exception 'merchant_order_invalid'
            using errcode = '22023', detail = 'merchant_order_invalid';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    perform pg_advisory_xact_lock(hashtext(p_ledger_id::text));

    -- 等待排序锁期间成员资格可能被撤销，取得锁后重新验证。
    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if not exists (
        select 1 from public.ledger l
        where l.id = p_ledger_id and l.is_archived = false
    ) then
        raise exception 'ledger_not_found'
            using errcode = 'P0002', detail = 'ledger_not_found';
    end if;

    select coalesce(array_agg(locked_merchant.id order by locked_merchant.id), '{}'::uuid[])
      into v_active_ids
      from (
          select mt.id
          from public.merchant mt
          where mt.ledger_id = p_ledger_id
            and mt.is_archived = false
          order by mt.id
          for update
      ) locked_merchant;

    select coalesce(array_agg(submitted.merchant_id order by submitted.merchant_id), '{}'::uuid[])
      into v_submitted_ids
      from unnest(p_merchant_ids) submitted(merchant_id);

    if v_submitted_ids is distinct from v_active_ids then
        raise exception 'merchant_set_invalid'
            using errcode = '22023', detail = 'merchant_set_invalid';
    end if;

    with submitted_order as (
        select submitted.merchant_id, submitted.position
        from unnest(p_merchant_ids) with ordinality submitted(merchant_id, position)
    )
    update public.merchant mt
       set sort_order = (submitted_order.position - 1)::integer
      from submitted_order
     where mt.id = submitted_order.merchant_id
       and mt.ledger_id = p_ledger_id
       and mt.is_archived = false;

    get diagnostics v_updated_count = row_count;
    if v_updated_count <> v_merchant_count then
        raise exception 'merchant_write_failed'
            using errcode = 'P0001', detail = 'merchant_write_failed';
    end if;

    return v_updated_count;
end;
$$;


ALTER FUNCTION "public"."reorder_merchants"("p_ledger_id" "uuid", "p_merchant_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."replace_transaction_payments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_payments" "jsonb", "p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_payment_index integer;
    v_account_id uuid;
    v_amount numeric;
    v_delta numeric(14,2);
    v_item_delta_total numeric;
    v_items_all_income boolean;
    v_new_account_ids uuid[];
    v_new_deltas numeric(14,2)[] := array[]::numeric(14,2)[];
    v_old_account_ids uuid[];
    v_old_deltas numeric(14,2)[];
    v_all_account_ids uuid[];
    v_locked_account_count integer;
    v_multi_account_payment_enabled boolean;
begin
    v_new_account_ids := public.transaction_payment_account_ids(p_ledger_id, p_payments);

    select
        coalesce(sum(case when c.type = 'income' then ti.amount else -ti.amount end), 0),
        coalesce(bool_and(c.type = 'income'), false)
    into v_item_delta_total, v_items_all_income
    from public.transaction_item ti
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.transaction_record_id = p_transaction_record_id
      and ti.ledger_id = p_ledger_id;

    if array_length(v_new_account_ids, 1) = 1 then
        -- 单账户不提交金额：余额变动 = 收入合计 − 支出合计。
        v_new_deltas := array[v_item_delta_total::numeric(14,2)];
    else
        -- 账本关闭多账户付款时拒绝多行（#931）。与 prevent_disable_multi_account_payment_with_records
        -- 互斥：锁住账本行，避免关闭开关与保存多账户记录并发时两边都通过检查。
        -- 与 validate_transaction_item_special_status 读取开关时的锁等级一致（FOR UPDATE），
        -- 并在下面锁账户之前取得，保持 record → ledger → account 的锁顺序。
        select l.multi_account_payment_enabled
        into v_multi_account_payment_enabled
        from public.ledger l
        where l.id = p_ledger_id
        for update;

        if v_multi_account_payment_enabled is distinct from true then
            raise exception 'payment_multi_account_disabled'
                using errcode = '22023', detail = 'payment_multi_account_disabled';
        end if;

        -- 多账户金额为非负数。纯收入记为流入，混合明细由延迟约束拒绝。
        for v_payment_index in 0..array_length(v_new_account_ids, 1) - 1
        loop
            begin
                v_amount := nullif(p_payments -> v_payment_index ->> 'amount', '')::numeric;
            exception when invalid_text_representation then
                raise exception 'amount_invalid'
                    using errcode = '22023', detail = 'amount_invalid';
            end;

            if v_amount is null then
                raise exception 'payment_amount_required'
                    using errcode = '22023', detail = 'payment_amount_required';
            end if;

            if v_amount < 0 or v_amount <> round(v_amount, 2) or v_amount >= 1e12 then
                raise exception 'amount_invalid'
                    using errcode = '22023', detail = 'amount_invalid';
            end if;

            v_new_deltas := array_append(
                v_new_deltas,
                (case when v_items_all_income then v_amount else -v_amount end)::numeric(14,2)
            );
        end loop;
    end if;

    select
        coalesce(array_agg(p.account_id order by p.account_id), array[]::uuid[]),
        coalesce(array_agg(p.balance_delta order by p.account_id), array[]::numeric(14,2)[])
    into v_old_account_ids, v_old_deltas
    from public.transaction_payment p
    where p.transaction_record_id = p_transaction_record_id
      and p.ledger_id = p_ledger_id;

    -- 锁顺序：调用方已锁 ledger（需要时）→ record → item / 关联目标；这里按 UUID 一次性锁「旧 ∪ 新」账户。
    -- 使用 FOR NO KEY UPDATE：与余额 UPDATE 本身的锁等级一致，不与明细 / 付款明细外键检查的
    -- KEY SHARE 冲突，避免「先写明细、后锁账户」的两个事务交叉等待。
    v_all_account_ids := array(
        select distinct account_id
        from unnest(v_old_account_ids || v_new_account_ids) as account_id
        order by account_id
    );

    perform 1
    from public.account a
    where a.ledger_id = p_ledger_id
      and a.id = any(v_all_account_ids)
    order by a.id
    for no key update;
    get diagnostics v_locked_account_count = row_count;

    -- 新账户必须属于本账本且未归档；旧账户已归档时与现状一致，整笔不可编辑。
    if v_locked_account_count <> coalesce(array_length(v_all_account_ids, 1), 0)
       or exists (
           select 1
           from public.account a
           where a.ledger_id = p_ledger_id
             and a.id = any(v_all_account_ids)
             and a.is_archived
       ) then
        raise exception 'account_invalid'
            using errcode = '22023', detail = 'account_invalid';
    end if;

    delete from public.transaction_payment p
    where p.transaction_record_id = p_transaction_record_id
      and p.ledger_id = p_ledger_id;

    insert into public.transaction_payment (
        ledger_id, transaction_record_id, account_id, amount, balance_delta,
        sort_order, created_by
    )
    select
        p_ledger_id,
        p_transaction_record_id,
        new_payment.account_id,
        abs(new_payment.balance_delta),
        new_payment.balance_delta,
        (new_payment.ordinality - 1)::integer,
        p_user_id
    from unnest(v_new_account_ids, v_new_deltas)
        with ordinality as new_payment(account_id, balance_delta, ordinality);

    for v_account_id, v_delta in
        select movement.account_id, sum(movement.balance_delta)
        from (
            select account_id, balance_delta
            from unnest(v_new_account_ids, v_new_deltas) as n(account_id, balance_delta)
            union all
            select account_id, -balance_delta
            from unnest(v_old_account_ids, v_old_deltas) as o(account_id, balance_delta)
        ) movement
        group by movement.account_id
        having sum(movement.balance_delta) <> 0
        order by movement.account_id
    loop
        perform public.apply_account_balance_delta(
            p_ledger_id,
            v_account_id,
            v_delta,
            p_user_id
        );
    end loop;
end;
$$;


ALTER FUNCTION "public"."replace_transaction_payments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_payments" "jsonb", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."request_locale"() RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case v.locale when 'ja' then 'ja' when 'en' then 'en' else 'zh-CN' end
    from (
        select nullif(current_setting('request.headers', true), '')::json ->> 'x-app-locale' as locale
    ) v;
$$;


ALTER FUNCTION "public"."request_locale"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."request_locale"() IS '本次请求的界面语言（zh-CN / ja / en），取自请求头 x-app-locale，没有时为 zh-CN。';



CREATE OR REPLACE FUNCTION "public"."request_transaction_attachment_upload"("p_ledger_id" "uuid", "p_byte_size" integer, "p_width" integer, "p_height" integer) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_id uuid := extensions.gen_random_uuid();
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;
    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;
    if p_byte_size not between 1 and 2097152
       or p_width not between 1 and 20000
       or p_height not between 1 and 20000 then
        raise exception 'attachment_invalid'
            using errcode = '22023', detail = 'attachment_invalid';
    end if;
    insert into public.transaction_attachment(
        id, ledger_id, status, storage_path, thumbnail_path,
        byte_size, width, height, created_by
    )
    values (
        v_id, p_ledger_id, 'pending',
        p_ledger_id::text || '/' || v_id::text || '.jpg',
        p_ledger_id::text || '/' || v_id::text || '_thumb.jpg',
        p_byte_size, p_width, p_height, auth.uid()
    );
    return v_id;
end;
$$;


ALTER FUNCTION "public"."request_transaction_attachment_upload"("p_ledger_id" "uuid", "p_byte_size" integer, "p_width" integer, "p_height" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."require_own_import_job"("p_job_id" "uuid") RETURNS "public"."import_job"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_job public.import_job;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;
    select * into v_job
    from public.import_job job_row
    where job_row.id = p_job_id
      and job_row.created_by = auth.uid()
    for update;
    if not found or not public.current_user_can_write_ledger(v_job.ledger_id) then
        raise exception 'import_job_not_found'
            using errcode = '22023', detail = 'import_job_not_found';
    end if;
    return v_job;
end;
$$;


ALTER FUNCTION "public"."require_own_import_job"("p_job_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."restore_transaction_record"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_account_id uuid;
    v_account_delta numeric(14,2);
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    perform 1 from public.ledger l where l.id = p_ledger_id for update;

    update public.transaction_record tr
    set status = 'active',
        deleted_by = null,
        deleted_at = null,
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'deleted';
    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    -- 已归档账户由 apply_account_balance_delta 拒绝，与删除时一致。
    for v_account_id, v_account_delta in
        select m.account_id, sum(m.balance_delta)
        from public.transaction_account_movement m
        where m.transaction_record_id = p_transaction_record_id
          and m.ledger_id = p_ledger_id
        group by m.account_id
        order by m.account_id
    loop
        perform public.apply_account_balance_delta(p_ledger_id, v_account_id, v_account_delta, v_user_id);
    end loop;
end;
$$;


ALTER FUNCTION "public"."restore_transaction_record"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."restore_transaction_record_attachments"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_snapshot" "jsonb") RETURNS "uuid"[]
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_attachment jsonb;
    v_ids uuid[] := array[]::uuid[];
begin
    for v_attachment in select * from jsonb_array_elements(p_snapshot -> 'attachments')
    loop
        if not exists (
            select 1 from public.transaction_attachment a where a.id = (v_attachment ->> 'id')::uuid
        ) then
            insert into public.transaction_attachment (
                id, ledger_id, transaction_record_id, status, storage_path, thumbnail_path,
                byte_size, width, height, created_by
            ) values (
                (v_attachment ->> 'id')::uuid, p_ledger_id, p_record_id, 'uploaded',
                v_attachment ->> 'storagePath', v_attachment ->> 'thumbnailPath',
                (v_attachment ->> 'byteSize')::integer, (v_attachment ->> 'width')::integer,
                (v_attachment ->> 'height')::integer, (v_attachment ->> 'createdBy')::uuid
            );
            delete from public.transaction_attachment_storage_deletion d
            where d.storage_path = v_attachment ->> 'storagePath'
              and d.thumbnail_path = v_attachment ->> 'thumbnailPath';
        end if;
        v_ids := array_append(v_ids, (v_attachment ->> 'id')::uuid);
    end loop;
    return v_ids;
end;
$$;


ALTER FUNCTION "public"."restore_transaction_record_attachments"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_snapshot" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revert_entity_snapshot"("p_target_type" "text", "p_target_id" "uuid", "p_before" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_archived boolean := coalesce((p_before ->> 'archived')::boolean, false);
    v_alias_ids uuid[];
    v_alias jsonb;
    v_ledger_id uuid;
begin
    if p_target_type = 'merchant' then
        select coalesce(array_agg((a ->> 'id')::uuid), '{}')
        into v_alias_ids
        from jsonb_array_elements(p_before -> 'aliases') a;

        -- 先归档改前没有的别名，释放名称；首选别名最后再设。
        update public.merchant_alias
        set is_archived = true, archived_at = now(), archived_by = v_user_id,
            is_preferred = false, updated_by = v_user_id
        where merchant_id = p_target_id
          and not is_archived
          and not (id = any (v_alias_ids));
        update public.merchant_alias
        set is_preferred = false, updated_by = v_user_id
        where merchant_id = p_target_id and is_preferred;

        if not v_archived then
            perform public.set_entity_archived('merchant', p_target_id, false);
        end if;
        update public.merchant
        set name = p_before ->> 'name',
            note = p_before ->> 'note',
            website_url = p_before ->> 'websiteUrl',
            updated_by = v_user_id
        where id = p_target_id;

        for v_alias in select * from jsonb_array_elements(p_before -> 'aliases')
        loop
            update public.merchant_alias
            set is_archived = false, archived_at = null, archived_by = null,
                is_preferred = coalesce((v_alias ->> 'preferred')::boolean, false),
                updated_by = v_user_id
            where id = (v_alias ->> 'id')::uuid and merchant_id = p_target_id;
        end loop;

        delete from public.merchant_tag_links l
        where l.merchant_id = p_target_id
          and not exists (
              select 1 from jsonb_array_elements_text(p_before -> 'tagIds') t
              where t::uuid = l.tag_id
          );
        insert into public.merchant_tag_links (merchant_id, tag_id)
        select p_target_id, t::uuid
        from jsonb_array_elements_text(p_before -> 'tagIds') t
        join public.merchant_tags mt on mt.id = t::uuid and not mt.is_archived
        where not exists (
            select 1 from public.merchant_tag_links l
            where l.merchant_id = p_target_id and l.tag_id = t::uuid
        );

        if v_archived then
            perform public.set_entity_archived('merchant', p_target_id, true);
        end if;
    elsif p_target_type = 'category' then
        if not v_archived then
            perform public.set_entity_archived('category', p_target_id, false);
        end if;
        update public.category
        set type = p_before ->> 'type',
            parent_id = (p_before ->> 'parentId')::uuid,
            name = p_before ->> 'name',
            icon_name = p_before ->> 'iconName',
            color = p_before ->> 'color',
            updated_by = v_user_id
        where id = p_target_id;
        if v_archived then
            perform public.set_entity_archived('category', p_target_id, true);
        end if;
    elsif p_target_type = 'account' then
        select a.ledger_id into v_ledger_id from public.account a where a.id = p_target_id;
        if not v_archived then
            perform public.set_entity_archived('account', p_target_id, false);
        end if;
        update public.account
        set name = p_before ->> 'name',
            type = p_before ->> 'type',
            currency = p_before ->> 'currency',
            closing_day = (p_before ->> 'closingDay')::integer,
            payment_due_day = (p_before ->> 'paymentDueDay')::integer,
            credit_limit = (p_before ->> 'creditLimit')::numeric,
            website_url = p_before ->> 'websiteUrl',
            updated_by = v_user_id
        where id = p_target_id;

        -- 持有人与快照不同时整组换回。
        if (public.ledger_entity_activity_snapshot('account', p_target_id) -> 'holders')
           is distinct from (p_before -> 'holders') then
            delete from public.account_holder where account_id = p_target_id;
            insert into public.account_holder (
                ledger_id, account_id, user_id, placeholder_id, role, share_ratio, created_by, updated_by
            )
            select v_ledger_id, p_target_id,
                   (h ->> 'userId')::uuid, (h ->> 'placeholderId')::uuid,
                   h ->> 'role', (h ->> 'shareRatio')::numeric, v_user_id, v_user_id
            from jsonb_array_elements(p_before -> 'holders') h;
        end if;
        if v_archived then
            perform public.set_entity_archived('account', p_target_id, true);
        end if;
    elsif p_target_type = 'merchant_tag' then
        if not v_archived then
            perform public.set_entity_archived('merchant_tag', p_target_id, false);
        end if;
        update public.merchant_tags
        set name = p_before ->> 'name',
            icon = p_before ->> 'icon'
        where id = p_target_id;
        if v_archived then
            perform public.set_entity_archived('merchant_tag', p_target_id, true);
        end if;
    end if;
end;
$$;


ALTER FUNCTION "public"."revert_entity_snapshot"("p_target_type" "text", "p_target_id" "uuid", "p_before" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revert_transaction_record_references"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_item jsonb;
begin
    update public.transaction_record tr
    set merchant_id = (p_before ->> 'merchantId')::uuid,
        updated_by = auth.uid()
    where tr.id = p_record_id
      and tr.ledger_id = p_ledger_id
      and tr.merchant_id is distinct from (p_before ->> 'merchantId')::uuid;

    -- 与合并分类相同：允许改有关联的明细的分类。
    perform set_config('kuranote.category_merge_flow', 'on', true);
    for v_item in select * from jsonb_array_elements(p_before -> 'items')
    loop
        update public.transaction_item ti
        set category_id = (v_item ->> 'categoryId')::uuid,
            updated_by = auth.uid()
        where ti.id = (v_item ->> 'id')::uuid
          and ti.transaction_record_id = p_record_id
          and ti.ledger_id = p_ledger_id
          and ti.category_id is distinct from (v_item ->> 'categoryId')::uuid;
    end loop;
    perform set_config('kuranote.category_merge_flow', 'off', true);
end;
$$;


ALTER FUNCTION "public"."revert_transaction_record_references"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revert_transaction_record_update"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_items jsonb;
    v_payments jsonb;
    v_from jsonb;
    v_to jsonb;
    v_fee jsonb;
begin
    if p_before ->> 'type' = 'normal' then
        select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
            'id', case when exists (
                select 1 from public.transaction_item ti
                where ti.id = (i ->> 'id')::uuid and ti.transaction_record_id = p_record_id
            ) then i ->> 'id' end,
            'amount', i -> 'amount',
            'categoryId', i -> 'categoryId',
            'specialStatus', i -> 'specialStatus',
            'manuallySettled', i -> 'manuallySettled'
        )) order by ordinality), '[]'::jsonb)
        into v_items
        from jsonb_array_elements(p_before -> 'items') with ordinality as e(i, ordinality);

        -- 单账户付款不提交金额（与前端一致）。
        select coalesce(jsonb_agg(case
            when jsonb_array_length(p_before -> 'payments') = 1 then jsonb_build_object('accountId', p -> 'accountId')
            else p
        end order by ordinality), '[]'::jsonb)
        into v_payments
        from jsonb_array_elements(p_before -> 'payments') with ordinality as e(p, ordinality);

        perform public.update_transaction(
            p_ledger_id, p_record_id, 'normal',
            (p_before ->> 'transactionAt')::timestamptz,
            v_items, v_payments,
            (p_before ->> 'merchantId')::uuid,
            p_before ->> 'note',
            public.restore_transaction_record_attachments(p_ledger_id, p_record_id, p_before)
        );
    elsif p_before ->> 'type' = 'transfer' then
        select i into v_from from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' = 'null'::jsonb and (i ->> 'balanceDelta')::numeric < 0 limit 1;
        select i into v_to from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' = 'null'::jsonb and (i ->> 'balanceDelta')::numeric > 0 limit 1;
        select i into v_fee from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' <> 'null'::jsonb limit 1;

        perform public.update_transfer_transaction(
            p_ledger_id, p_record_id,
            (p_before ->> 'transactionAt')::timestamptz,
            (v_from ->> 'amount')::numeric,
            (v_from ->> 'accountId')::uuid,
            (v_to ->> 'accountId')::uuid,
            p_before ->> 'note',
            (v_to ->> 'amount')::numeric,
            (v_fee ->> 'amount')::numeric
        );
    else
        perform public.update_balance_adjustment_transaction(
            p_ledger_id, p_record_id,
            (p_before ->> 'transactionAt')::timestamptz,
            p_before ->> 'note'
        );
    end if;
end;
$$;


ALTER FUNCTION "public"."revert_transaction_record_update"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revoke_ledger_invite"("p_ledger_id" "uuid", "p_invite_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_invite public.ledger_invite;
    v_placeholder_id uuid;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_ledger_id is null or p_invite_id is null then
        raise exception 'invite_invalid'
            using errcode = '22023', detail = 'invite_invalid';
    end if;

    if not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    perform 1 from public.ledger l where l.id = p_ledger_id for update;

    -- 邀请的绑定关系创建后不可修改，锁前读取仅用于确定需要锁定的占位。
    select li.placeholder_id
      into v_placeholder_id
      from public.ledger_invite li
     where li.id = p_invite_id
       and li.ledger_id = p_ledger_id;

    if v_placeholder_id is not null then
        perform 1
        from public.ledger_placeholder_member p
        where p.id = v_placeholder_id
        for update;
    end if;

    select *
      into v_invite
      from public.ledger_invite li
     where li.id = p_invite_id
       and li.ledger_id = p_ledger_id
     for update;

    if v_invite.id is null then
        raise exception 'invite_invalid'
            using errcode = 'P0002', detail = 'invite_invalid';
    end if;

    if v_invite.accepted_at is not null then
        raise exception 'invite_already_used'
            using errcode = '23505', detail = 'invite_already_used';
    end if;

    if v_invite.revoked_at is not null then
        raise exception 'invite_already_revoked'
            using errcode = '23505', detail = 'invite_already_revoked';
    end if;

    -- 保留历史 placeholder_id；revoked_at 使部分唯一索引立即释放该占位。
    update public.ledger_invite
       set revoked_at = now(),
           revoked_by = v_user_id,
           invite_token = null
     where id = v_invite.id;
end;
$$;


ALTER FUNCTION "public"."revoke_ledger_invite"("p_ledger_id" "uuid", "p_invite_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_account_initial_current_balance"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    new.current_balance = new.initial_balance;
    return new;
end;
$$;


ALTER FUNCTION "public"."set_account_initial_current_balance"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_entity_archived"("p_target_type" "text", "p_target_id" "uuid", "p_archived" boolean) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
begin
    if p_target_type = 'merchant' then
        update public.merchant
        set is_archived = p_archived,
            archived_at = case when p_archived then now() end,
            archived_by = case when p_archived then v_user_id end,
            updated_by = v_user_id
        where id = p_target_id and is_archived is distinct from p_archived;
    elsif p_target_type = 'category' then
        update public.category
        set is_archived = p_archived,
            archived_at = case when p_archived then now() end,
            archived_by = case when p_archived then v_user_id end,
            updated_by = v_user_id
        where id = p_target_id and is_archived is distinct from p_archived;
    elsif p_target_type = 'account' then
        update public.account
        set is_archived = p_archived,
            archived_at = case when p_archived then now() end,
            archived_by = case when p_archived then v_user_id end,
            updated_by = v_user_id
        where id = p_target_id and is_archived is distinct from p_archived;
    elsif p_target_type = 'merchant_tag' then
        update public.merchant_tags
        set is_archived = p_archived,
            archived_at = case when p_archived then now() end,
            archived_by = case when p_archived then v_user_id end
        where id = p_target_id and is_archived is distinct from p_archived;
        if p_archived then
            delete from public.merchant_tag_links where tag_id = p_target_id;
        end if;
    end if;
end;
$$;


ALTER FUNCTION "public"."set_entity_archived"("p_target_type" "text", "p_target_id" "uuid", "p_archived" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_ledger_member_display_setting_audit_user"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
declare
    v_user_id uuid;
begin
    v_user_id = auth.uid();

    if v_user_id is null then
        return new;
    end if;

    if tg_op = 'INSERT' then
        new.created_by = v_user_id;
        new.updated_by = v_user_id;
    else
        new.created_by = old.created_by;
        new.updated_by = v_user_id;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."set_ledger_member_display_setting_audit_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    new.updated_at = now();
    return new;
end;
$$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_account_name_scope"("p_account_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform 1 from public.account where id = p_account_id for update;
    delete from public.account_name_scope s
    where s.account_id = p_account_id and not exists (
        select 1 from public.account a where a.id = p_account_id and not a.is_archived
    );
    insert into public.account_name_scope (
        account_id, ledger_id, name, type, currency, holder_user_id, holder_placeholder_id
    )
    select a.id, a.ledger_id, lower(a.name), a.type, a.currency, h.user_id, h.placeholder_id
    from public.account a left join public.account_holder h on h.account_id = a.id
    where a.id = p_account_id and not a.is_archived
    on conflict (account_id) do update set
        ledger_id = excluded.ledger_id, name = excluded.name,
        type = excluded.type, currency = excluded.currency,
        holder_user_id = excluded.holder_user_id,
        holder_placeholder_id = excluded.holder_placeholder_id;
end;
$$;


ALTER FUNCTION "public"."sync_account_name_scope"("p_account_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_recurring_occurrence_on_record_status"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    update public.recurring_entry_occurrence o
    set status = case when new.status = 'deleted' then 'skipped' else 'recorded' end
    where o.transaction_record_id = new.id
      and o.status = case when new.status = 'deleted' then 'recorded' else 'skipped' end;
    return null;
end;
$$;


ALTER FUNCTION "public"."sync_recurring_occurrence_on_record_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_transaction_attachments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_attachment_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_ids uuid[] := coalesce(p_attachment_ids, array[]::uuid[]);
    v_valid_count integer;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000', detail = 'not_authenticated';
    end if;
    if not public.current_user_can_mutate_transaction(p_ledger_id, p_transaction_record_id) then
        raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
    end if;
    perform 1 from public.transaction_record
    where id = p_transaction_record_id and ledger_id = p_ledger_id
      and type = 'normal' and status = 'active';
    if not found then
        raise exception 'attachment_invalid' using errcode = '22023', detail = 'attachment_invalid';
    end if;
    if cardinality(v_ids) > 5
       or array_position(v_ids, null) is not null
       or (select count(distinct id) from unnest(v_ids) as ids(id)) <> cardinality(v_ids) then
        raise exception 'attachment_invalid' using errcode = '22023', detail = 'attachment_invalid';
    end if;

    -- 固定加锁顺序，避免并发认领时发生交叉等待。
    select count(*) into v_valid_count
    from (
        select id
        from public.transaction_attachment
        where id = any(v_ids)
          and ledger_id = p_ledger_id
          and status = 'uploaded'
          and (
              transaction_record_id = p_transaction_record_id
              or (transaction_record_id is null and created_by = auth.uid())
          )
        order by id
        for update
    ) as available;
    if v_valid_count <> cardinality(v_ids) then
        raise exception 'attachment_invalid' using errcode = '22023', detail = 'attachment_invalid';
    end if;

    delete from public.transaction_attachment
    where ledger_id = p_ledger_id
      and transaction_record_id = p_transaction_record_id
      and not (id = any(v_ids));

    update public.transaction_attachment
    set transaction_record_id = p_transaction_record_id,
        sort_order = array_position(v_ids, id) - 1
    where ledger_id = p_ledger_id and id = any(v_ids);
end;
$$;


ALTER FUNCTION "public"."sync_transaction_attachments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_attachment_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_currency_decimal_places"("p_currency" "text") RETURNS integer
    LANGUAGE "sql" IMMUTABLE PARALLEL SAFE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case upper(trim(coalesce(p_currency, '')))
        when 'BHD' then 3 when 'KWD' then 3 when 'OMR' then 3
        when 'CNY' then 2 when 'EUR' then 2 when 'GBP' then 2
        when 'HKD' then 2 when 'SGD' then 2 when 'THB' then 2
        when 'TWD' then 2 when 'USD' then 2
        else 0 end;
$$;


ALTER FUNCTION "public"."transaction_currency_decimal_places"("p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_item_payload_note"("p_item" "jsonb") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select nullif(btrim(p_item ->> 'note'), '');
$$;


ALTER FUNCTION "public"."transaction_item_payload_note"("p_item" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_link_allocations"("p_ledger_id" "uuid", "p_target_id" "uuid") RETURNS TABLE("target_id" "uuid", "income_id" "uuid", "is_refund" boolean, "income_amount" numeric, "income_currency" "text", "target_currency" "text", "converted_amount" numeric, "applied_target" numeric, "applied_income" numeric, "rate" numeric, "rate_date" "date")
    LANGUAGE "sql" STABLE
    AS $$
with target as (
    select
        ti.id, ti.amount,
        tr.status = 'active' as is_active,
        coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a
              on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = ti.ledger_id
              and p.transaction_record_id = ti.transaction_record_id
            order by p.sort_order, p.id
            limit 1
        ), ledger.base_currency) as currency,
        ledger.base_currency
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id and tr.ledger_id = ti.ledger_id
    join public.ledger ledger on ledger.id = ti.ledger_id
    where ti.ledger_id = p_ledger_id and ti.id = p_target_id
),
links as (
    select
        l.refund_income_item_id as income_id,
        l.refund_amount as amount,
        true as is_refund
    from public.transaction_item_refund_link l
    where l.ledger_id = p_ledger_id and l.refunded_item_id = p_target_id
    union all
    select
        l.reimbursement_income_item_id,
        l.reimbursement_amount,
        false
    from public.transaction_item_reimbursement_link l
    where l.ledger_id = p_ledger_id and l.target_expense_item_id = p_target_id
),
events as (
    select
        target.id as target_id,
        target.amount as target_amount,
        target.is_active as target_active,
        target.currency as target_currency,
        link.income_id,
        link.amount as income_amount,
        link.is_refund,
        coalesce((
            select a.currency
            from public.transaction_payment p
            join public.account a
              on a.id = p.account_id and a.ledger_id = p.ledger_id
            where p.ledger_id = income.ledger_id
              and p.transaction_record_id = income.transaction_record_id
            order by p.sort_order, p.id
            limit 1
        ), target.base_currency) as income_currency,
        record.transaction_at,
        record.created_at as record_created_at,
        income.sort_order
    from target
    join links link on true
    join public.transaction_item income
      on income.id = link.income_id and income.ledger_id = p_ledger_id
    join public.transaction_record record
      on record.id = income.transaction_record_id
     and record.ledger_id = income.ledger_id
     and record.status = 'active'
),
rated as (
    select e.*, fx.rate, fx.rate_date,
        case when fx.rate > 0 then round(
            e.income_amount * fx.rate,
            public.transaction_currency_decimal_places(e.target_currency)
        ) else 0::numeric end as converted_amount
    from events e
    cross join lateral public.exchange_rate_with_date(
        e.income_currency,
        e.target_currency,
        public.transaction_record_local_date(e.transaction_at)
    ) fx
),
ordered as (
    select rated.*,
        coalesce(sum(rated.converted_amount) over (
            partition by rated.target_id
            order by rated.transaction_at, rated.record_created_at,
                     rated.sort_order, rated.income_id
            rows between unbounded preceding and 1 preceding
        ), 0::numeric) as prior_amount
    from rated
),
allocated as (
    select ordered.*,
        case when ordered.target_active and ordered.rate > 0 then
            least(
                ordered.converted_amount,
                greatest(ordered.target_amount - ordered.prior_amount, 0::numeric)
            )
        else 0::numeric end as actual_target
    from ordered
)
select
    a.target_id, a.income_id, a.is_refund, a.income_amount,
    a.income_currency, a.target_currency, a.converted_amount,
    a.actual_target as applied_target,
    case
        when a.rate > 0 and a.target_active
             and a.actual_target = a.converted_amount then a.income_amount
        when a.rate > 0 then round(
            a.actual_target / a.rate,
            public.transaction_currency_decimal_places(a.income_currency)
        )
        else 0::numeric
    end as applied_income,
    a.rate, a.rate_date
from allocated a;
$$;


ALTER FUNCTION "public"."transaction_link_allocations"("p_ledger_id" "uuid", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_link_allocations_for_targets"("p_ledger_id" "uuid", "p_target_ids" "uuid"[]) RETURNS TABLE("target_id" "uuid", "income_id" "uuid", "is_refund" boolean, "income_amount" numeric, "income_currency" "text", "target_currency" "text", "converted_amount" numeric, "applied_target" numeric, "applied_income" numeric, "rate" numeric, "rate_date" "date")
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select allocated.*
    from unnest(p_target_ids) as target(target_id)
    cross join lateral public.transaction_link_allocations(p_ledger_id, target.target_id) allocated;
$$;


ALTER FUNCTION "public"."transaction_link_allocations_for_targets"("p_ledger_id" "uuid", "p_target_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_offset_merchant_history"("p_ledger_id" "uuid", "p_kind" "text", "p_source_merchant_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("source_merchant_id" "uuid", "merchant_id" "uuid", "transaction_at" timestamp with time zone, "habit_tier" integer)
    LANGUAGE "sql" STABLE
    AS $$
  with links as not materialized (
    select l.refunded_item_id target_id, l.refund_income_item_id income_id
      from public.transaction_item_refund_link l where p_kind = 'refund' and l.ledger_id = p_ledger_id
    union all
    select l.target_expense_item_id, l.reimbursement_income_item_id
      from public.transaction_item_reimbursement_link l where p_kind = 'reimbursement' and l.ledger_id = p_ledger_id
  ), targets as (
    -- 来源商家先走商家、明细索引；账本回退只枚举有关联的目标，不扫全账本记录。
    select e.id
      from public.transaction_record er
      join public.transaction_item e on e.transaction_record_id = er.id and e.ledger_id = p_ledger_id
      where p_source_merchant_id is not null and er.merchant_id = p_source_merchant_id
        and er.ledger_id = p_ledger_id and er.status = 'active'
    union
    select l.target_id from links l where p_source_merchant_id is null
  )
  select er.merchant_id, ir.merchant_id, ir.transaction_at, public.entry_habit_tier(ir.id, ir.created_by)
    from targets t
    join public.transaction_item e on e.id = t.id and e.ledger_id = p_ledger_id
    join public.transaction_record er on er.id = e.transaction_record_id and er.ledger_id = p_ledger_id and er.status = 'active'
    -- 保留相关子查询边界，使每个目标通过已有核销目标索引查找，避免整张关联表散列扫描。
    cross join lateral (select l.income_id from links l where l.target_id = t.id offset 0) l
    join public.transaction_item i on i.id = l.income_id and i.ledger_id = p_ledger_id
    join public.transaction_record ir on ir.id = i.transaction_record_id and ir.ledger_id = p_ledger_id and ir.status = 'active'
    join public.merchant m on m.id = ir.merchant_id and m.ledger_id = p_ledger_id and not m.is_archived;
$$;


ALTER FUNCTION "public"."transaction_offset_merchant_history"("p_ledger_id" "uuid", "p_kind" "text", "p_source_merchant_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_payment_account_ids"("p_ledger_id" "uuid", "p_payments" "jsonb") RETURNS "uuid"[]
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_payment jsonb;
    v_account_id uuid;
    v_account_ids uuid[] := array[]::uuid[];
begin
    if jsonb_typeof(p_payments) is distinct from 'array'
       or jsonb_array_length(p_payments) = 0 then
        raise exception 'payment_required'
            using errcode = '22023', detail = 'payment_required';
    end if;

    for v_payment in select value from jsonb_array_elements(p_payments)
    loop
        begin
            v_account_id := nullif(v_payment ->> 'accountId', '')::uuid;
        exception when invalid_text_representation then
            v_account_id := null;
        end;

        if v_account_id is null or not exists (
            select 1
            from public.account a
            where a.id = v_account_id
              and a.ledger_id = p_ledger_id
              and a.is_archived = false
        ) then
            raise exception 'account_invalid'
                using errcode = '22023', detail = 'account_invalid';
        end if;

        if v_account_id = any(v_account_ids) then
            raise exception 'payment_account_duplicate'
                using errcode = '22023', detail = 'payment_account_duplicate';
        end if;

        v_account_ids := array_append(v_account_ids, v_account_id);
    end loop;

    return v_account_ids;
end;
$$;


ALTER FUNCTION "public"."transaction_payment_account_ids"("p_ledger_id" "uuid", "p_payments" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_record_activity_reference_only"("p_before" "jsonb", "p_after" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select p_before is not null
       and p_after is not null
       and p_before <> p_after
       and (p_before - 'merchantId' - 'items') = (p_after - 'merchantId' - 'items')
       and jsonb_array_length(p_before -> 'items') = jsonb_array_length(p_after -> 'items')
       and not exists (
           select 1
           from jsonb_array_elements(p_before -> 'items') b
           where not exists (
               select 1
               from jsonb_array_elements(p_after -> 'items') a
               where a ->> 'id' = b ->> 'id'
                 and (a - 'categoryId') = (b - 'categoryId')
           )
       );
$$;


ALTER FUNCTION "public"."transaction_record_activity_reference_only"("p_before" "jsonb", "p_after" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_record_activity_snapshot"("p_record_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select jsonb_build_object(
        'type', r.type,
        'status', r.status,
        'transactionAt', r.transaction_at,
        'merchantId', r.merchant_id,
        'title', r.title,
        'note', r.note,
        'items', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', ti.id,
                'accountId', ti.account_id,
                'categoryId', ti.category_id,
                'amount', ti.amount,
                'balanceDelta', ti.balance_delta,
                'specialStatus', ti.special_status,
                'manuallySettled', ti.manually_settled
            ) order by ti.sort_order, ti.id), '[]'::jsonb)
            from public.transaction_item ti
            where ti.transaction_record_id = r.id
        ),
        'payments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'accountId', p.account_id,
                'amount', p.amount
            ) order by p.sort_order, p.id), '[]'::jsonb)
            from public.transaction_payment p
            where p.transaction_record_id = r.id
        ),
        -- 这笔记录与其他记录之间的退款 / 报销关联（任一方向）。有关联的记录只记录、不能撤回。
        'linked', exists (
            select 1
            from public.transaction_item ti
            where ti.transaction_record_id = r.id
              and (
                  exists (
                      select 1 from public.transaction_item_refund_link l
                      where l.refunded_item_id = ti.id or l.refund_income_item_id = ti.id
                  )
                  or exists (
                      select 1 from public.transaction_item_reimbursement_link l
                      where l.target_expense_item_id = ti.id
                         or l.reimbursement_income_item_id = ti.id
                  )
              )
        ),
        'attachments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', a.id,
                'storagePath', a.storage_path,
                'thumbnailPath', a.thumbnail_path,
                'byteSize', a.byte_size,
                'width', a.width,
                'height', a.height,
                'createdBy', a.created_by
            ) order by a.sort_order, a.id), '[]'::jsonb)
            from public.transaction_attachment a
            where a.transaction_record_id = r.id
        )
    )
    from public.transaction_record r
    where r.id = p_record_id;
$$;


ALTER FUNCTION "public"."transaction_record_activity_snapshot"("p_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_record_activity_summary"("p_snapshot" "jsonb") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    select case when p_snapshot is null then null else jsonb_build_object(
        'type', p_snapshot ->> 'type',
        'merchantId', p_snapshot -> 'merchantId',
        'transactionAt', p_snapshot -> 'transactionAt',
        'amount', case p_snapshot ->> 'type'
            when 'normal' then (
                select coalesce(sum((i ->> 'amount')::numeric), 0)
                from jsonb_array_elements(p_snapshot -> 'items') i
            )
            when 'transfer' then (
                select (i ->> 'amount')::numeric
                from jsonb_array_elements(p_snapshot -> 'items') i
                where i -> 'categoryId' = 'null'::jsonb
                  and (i ->> 'balanceDelta')::numeric < 0
                limit 1
            )
            else (
                select (i ->> 'balanceDelta')::numeric
                from jsonb_array_elements(p_snapshot -> 'items') i
                limit 1
            )
        end,
        'accountId', coalesce(
            p_snapshot -> 'payments' -> 0 -> 'accountId',
            (
                select i -> 'accountId'
                from jsonb_array_elements(p_snapshot -> 'items') i
                where i -> 'accountId' <> 'null'::jsonb
                order by (i ->> 'balanceDelta')::numeric
                limit 1
            )
        )
    ) end;
$$;


ALTER FUNCTION "public"."transaction_record_activity_summary"("p_snapshot" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_record_currency"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
    -- 普通记录取付款账户（不变量保证同币种），转账 / 余额调整取明细账户。
    select a.currency
    from public.transaction_account_movement m
    join public.account a
      on a.id = m.account_id
     and a.ledger_id = m.ledger_id
    where m.ledger_id = p_ledger_id
      and m.transaction_record_id = p_transaction_record_id
    order by m.sort_order, m.account_id
    limit 1;
$$;


ALTER FUNCTION "public"."transaction_record_currency"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_record_local_date"("p_at" timestamp with time zone) RETURNS "date"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    return (p_at at time zone 'Asia/Tokyo')::date;
end;
$$;


ALTER FUNCTION "public"."transaction_record_local_date"("p_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_search_matched_records"("p_ledger_id" "uuid", "p_query" "text") RETURNS TABLE("record_id" "uuid", "transaction_at" timestamp with time zone, "created_at" timestamp with time zone, "merchant_id" "uuid")
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
with args as materialized (
    select
        lower(left(trim(coalesce(p_query, '')), 80)) as term,
        regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') as amount_term
)
, records as materialized (
    select tr.id, tr.type, tr.transaction_at, tr.created_at, tr.merchant_id, tr.note, tr.created_by
    from public.transaction_record tr
    where tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type in ('normal', 'transfer', 'balance_adjustment')
      and (select public.current_user_is_active_ledger_member(p_ledger_id))
)
, matched_merchants as materialized (
    select m.id
    from public.merchant m
    cross join args
    where m.ledger_id = p_ledger_id
      and args.term <> ''
      and strpos(lower(btrim(coalesce(m.name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
    union
    select ma.merchant_id
    from public.merchant_alias ma
    join public.merchant am
      on am.id = ma.merchant_id
    cross join args
    where am.ledger_id = p_ledger_id
      and args.term <> ''
      and not ma.is_archived
      and strpos(lower(btrim(ma.alias, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')), args.term) > 0
)
, matched_categories as materialized (
    select c.id
    from public.category c
    left join public.category pc
      on pc.id = c.parent_id and pc.ledger_id = c.ledger_id
    cross join args
    where c.ledger_id = p_ledger_id
      and args.term <> ''
      and (
          strpos(lower(c.name), args.term) > 0
          or strpos(lower(coalesce(pc.name, '')), args.term) > 0
      )
)
, item_text_hits as materialized (
    select distinct ti.transaction_record_id as record_id
    from public.transaction_item ti
    cross join args
    where ti.ledger_id = p_ledger_id
      and args.term <> ''
      and (
          ti.category_id in (select id from matched_categories)
          or strpos(lower(coalesce(ti.note, '')), args.term) > 0
      )
)
, amounts as materialized (
    select
        ti.transaction_record_id as record_id,
        coalesce(bool_or(
            ti.category_id is null
            and strpos(trim_scale(ti.amount)::text, (select amount_term from args)) > 0
        ), false) as has_transfer_amount,
        (array_agg(ti.balance_delta order by ti.sort_order, ti.id))[1] as first_delta,
        coalesce(sum(
            case
                when c.type = 'income' then ti.business_net_amount
                when c.type = 'expense' then -ti.business_net_amount
                else 0::numeric
            end
        ), 0::numeric) as net_amount,
        coalesce(bool_or(
            ti.category_id is not null
            and strpos(trim_scale(ti.amount)::text, (select amount_term from args)) > 0
        ), false) as has_item_amount
    from public.transaction_item_with_refund ti
    left join public.category c
      on c.id = ti.category_id and c.ledger_id = ti.ledger_id
    where ti.ledger_id = p_ledger_id
      and regexp_replace(left(trim(coalesce(p_query, '')), 80), '[[:space:],，¥￥円]', '', 'g') ~ '[0-9]'
    group by ti.transaction_record_id
)
select
    r.id as record_id,
    r.transaction_at,
    r.created_at,
    r.merchant_id
from records r
cross join args
left join public.app_user au on au.id = r.created_by
left join public.ledger_member_display_setting setting
  on setting.ledger_id = p_ledger_id and setting.user_id = r.created_by
left join amounts on amounts.record_id = r.id
where args.term = ''
   or (r.type = 'normal' and r.merchant_id in (select id from matched_merchants))
   or r.id in (select record_id from item_text_hits)
   or strpos(lower(left(btrim(coalesce(r.note, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
   or strpos(lower(left(btrim(coalesce(nullif(btrim(setting.display_name, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), ''), au.display_name, ''), U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), 80)), args.term) > 0
   or (
       args.amount_term ~ '[0-9]'
       and (
           (r.type = 'normal' and strpos(abs(trim_scale(coalesce(amounts.net_amount, 0::numeric)))::text, args.amount_term) > 0)
           or (r.type = 'transfer' and coalesce(amounts.has_transfer_amount, false))
           or (r.type = 'balance_adjustment' and strpos(coalesce(trim_scale(amounts.first_delta)::text, ''), args.amount_term) > 0)
           or (r.type = 'normal' and coalesce(amounts.has_item_amount, false))
       )
   );
$$;


ALTER FUNCTION "public"."transaction_search_matched_records"("p_ledger_id" "uuid", "p_query" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transaction_time_group_key"("p_group_by" "text", "p_at" timestamp with time zone) RETURNS "text"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_date date := (p_at at time zone 'Asia/Tokyo')::date;
begin
    return case p_group_by
        when 'year' then to_char(v_date, 'YYYY')
        when 'quarter' then to_char(v_date, 'YYYY') || '-Q' || to_char(v_date, 'Q')
        when 'month' then to_char(v_date, 'YYYY-MM')
        when 'week' then to_char(v_date - (extract(isodow from v_date)::integer - 1), 'YYYY-MM-DD')
        when 'day' then to_char(v_date, 'YYYY-MM-DD')
    end;
end;
$$;


ALTER FUNCTION "public"."transaction_time_group_key"("p_group_by" "text", "p_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transfer_items_consistent"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
with rows as (
 select ti.account_id,ti.category_id,ti.amount,ti.balance_delta,a.currency,c.system_key
 from public.transaction_item ti
 join public.account a on a.id=ti.account_id and a.ledger_id=ti.ledger_id
 left join public.category c on c.id=ti.category_id and c.ledger_id=ti.ledger_id
 where ti.ledger_id=p_ledger_id and ti.transaction_record_id=p_transaction_record_id
), base as (select * from rows where category_id is null),
 source as (select account_id from base where balance_delta<0)
select (select count(*) from rows) between 2 and 3
 and (select count(*) from base)=2
 and (select count(*) from base where balance_delta<0)=1
 and (select count(*) from base where balance_delta>0)=1
 and (select count(*) from base where public.is_valid_transfer_amount(amount) and amount=abs(balance_delta))=2
 and (select count(distinct account_id) from base)=2
 and ((select count(distinct currency) from base)=2 or (select count(distinct amount) from base)=1)
 and (select count(*) from rows where category_id is not null)<=1
 and not exists (select 1 from rows r where r.category_id is not null and (
  r.system_key is distinct from 'transfer_fee'
  or r.account_id is distinct from (select account_id from source)
  or not public.is_valid_transfer_amount(r.amount)
  or r.amount <> round(r.amount, public.transaction_currency_decimal_places(r.currency))
  or r.balance_delta is distinct from -r.amount
 ));
$$;


ALTER FUNCTION "public"."transfer_items_consistent"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."undo_import_job"("p_job_id" "uuid", "p_limit" integer DEFAULT 100) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_job public.import_job;
    v_record_id uuid;
    v_remaining integer;
begin
    v_job := public.require_own_import_job(p_job_id);
    if v_job.undone_at is not null then
        return 0;
    end if;
    if v_job.status not in ('completed', 'stopped') then
        raise exception 'import_job_not_finished'
            using errcode = '22023', detail = 'import_job_not_finished';
    end if;
    if not public.import_job_undo_available(v_job) then
        raise exception 'import_undo_expired'
            using errcode = 'P0001', detail = 'import_undo_expired';
    end if;
    if p_limit is null or p_limit < 1 or p_limit > 500 then
        raise exception 'import_undo_limit_invalid'
            using errcode = '22023', detail = 'import_undo_limit_invalid';
    end if;

    -- 已归档账户的记录不能删除（与删除单笔记录的口径一致）。
    if exists (
        select 1
        from (
            select active_row.transaction_record_id
            from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
            union all
            select linked_row.transaction_record_id
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
        ) record_row
        join public.transaction_account_movement movement_row
          on movement_row.ledger_id = v_job.ledger_id
         and movement_row.transaction_record_id = record_row.transaction_record_id
        join public.account account_row
          on account_row.ledger_id = movement_row.ledger_id
         and account_row.id = movement_row.account_id
        where account_row.is_archived
    ) then
        raise exception 'import_undo_account_archived'
            using errcode = 'P0001', detail = 'import_undo_account_archived';
    end if;

    if v_job.undo_started_at is null then
        update public.import_job
        set undo_started_at = now(), updated_at = now()
        where id = p_job_id;
    end if;

    for v_record_id in
        select candidate.transaction_record_id
        from (
            select linked_row.transaction_record_id, 0 as phase, 0 as seq
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
            union all
            select active_row.transaction_record_id,
                   case when exists (
                       select 1
                       from public.transaction_item income_item
                       where income_item.ledger_id = v_job.ledger_id
                         and income_item.transaction_record_id = active_row.transaction_record_id
                         and (
                             exists (
                                 select 1 from public.transaction_item_refund_link refund_link
                                 where refund_link.ledger_id = income_item.ledger_id
                                   and refund_link.refund_income_item_id = income_item.id
                             )
                             or exists (
                                 select 1 from public.transaction_item_reimbursement_link reimbursement_link
                                 where reimbursement_link.ledger_id = income_item.ledger_id
                                   and reimbursement_link.reimbursement_income_item_id = income_item.id
                             )
                         )
                   ) then 1 else 2 end,
                   active_row.seq
            from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        ) candidate
        order by candidate.phase, candidate.seq desc
        limit p_limit
    loop
        perform public.void_transaction(v_job.ledger_id, v_record_id);
    end loop;

    select (select count(*)::integer
            from public.import_job_active_records(p_job_id, v_job.ledger_id))
         + (select count(*)::integer
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id))
    into v_remaining;

    if v_remaining = 0 then
        update public.import_job
        set undone_at = now(), updated_at = now()
        where id = p_job_id;
    end if;
    return v_remaining;
end;
$$;


ALTER FUNCTION "public"."undo_import_job"("p_job_id" "uuid", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."undo_ledger_activity"("p_activity_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_activity public.ledger_activity;
    v_target public.ledger_activity_target;
    v_undone integer := 0;
    v_skipped integer := 0;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    select * into v_activity from public.ledger_activity a where a.id = p_activity_id;
    if not found or not public.current_user_is_active_ledger_member(v_activity.ledger_id) then
        raise exception 'activity_not_found' using errcode = 'P0002', detail = 'activity_not_found';
    end if;
    if not public.current_user_can_write_ledger(v_activity.ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    perform 1 from public.ledger l where l.id = v_activity.ledger_id for update;
    select * into v_activity from public.ledger_activity a where a.id = p_activity_id for update;

    if v_activity.undo_of is not null or v_activity.undone_at is not null then
        raise exception 'activity_undo_done' using errcode = 'P0001', detail = 'activity_undo_done';
    end if;
    if v_activity.created_at < now() - make_interval(days => public.ledger_activity_undo_days()) then
        raise exception 'activity_undo_expired' using errcode = 'P0001', detail = 'activity_undo_expired';
    end if;

    perform set_config('kuranote.activity_undo_of', p_activity_id::text, true);

    for v_target in
        select * from public.ledger_activity_target t
        where t.activity_id = p_activity_id
        order by public.ledger_activity_target_undo_phase(t), t.target_type, t.target_id
    loop
        if public.ledger_activity_target_undo_status(v_activity, v_target) <> 'ok' then
            v_skipped := v_skipped + 1;
            continue;
        end if;
        begin
            if v_target.target_type <> 'transaction_record' then
                if v_target.change in ('create', 'restore') then
                    perform public.set_entity_archived(v_target.target_type, v_target.target_id, true);
                else
                    perform public.revert_entity_snapshot(
                        v_target.target_type, v_target.target_id, v_target.before
                    );
                end if;
            elsif v_target.change in ('create', 'restore') then
                perform public.void_transaction(v_activity.ledger_id, v_target.target_id);
            elsif v_target.change = 'delete' then
                perform public.restore_transaction_record(v_activity.ledger_id, v_target.target_id);
            elsif public.transaction_record_activity_reference_only(v_target.before, v_target.after) then
                perform public.revert_transaction_record_references(
                    v_activity.ledger_id, v_target.target_id, v_target.before
                );
            else
                perform public.revert_transaction_record_update(
                    v_activity.ledger_id, v_target.target_id, v_target.before
                );
            end if;
            v_undone := v_undone + 1;
        exception when others then
            -- 名称重复、账户已有记录不能改币种等：这一项保持现状。
            v_skipped := v_skipped + 1;
        end;
    end loop;

    if v_undone = 0 then
        raise exception 'activity_undo_unavailable' using errcode = 'P0001', detail = 'activity_undo_unavailable';
    end if;

    update public.ledger_activity a
    set undone_at = now(), undone_by = v_user_id
    where a.id = p_activity_id;

    return jsonb_build_object('undone', v_undone, 'skipped', v_skipped);
end;
$$;


ALTER FUNCTION "public"."undo_ledger_activity"("p_activity_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_account_with_balance_adjustment"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_target_balance" numeric DEFAULT NULL::numeric, "p_adjustment_note" "text" DEFAULT NULL::"text", "p_placeholder_id" "uuid" DEFAULT NULL::"uuid", "p_website_url" "text" DEFAULT NULL::"text", "p_icon_url" "text" DEFAULT NULL::"text", "p_card_last_digits" "text"[] DEFAULT NULL::"text"[], "p_is_disabled" boolean DEFAULT NULL::boolean) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
 v_balance numeric;
 v_delta numeric;
 v_record_id uuid;
 v_user_id uuid := auth.uid();
begin
 if v_user_id is null then
  raise exception 'not_authenticated' using errcode = '28000', detail = 'not_authenticated';
 end if;
 if not public.current_user_can_manage_ledger(p_ledger_id) then
  raise exception 'ledger_forbidden' using errcode = '42501', detail = 'ledger_forbidden';
 end if;
 if p_target_balance is not null and (p_target_balance::text in ('NaN','Infinity','-Infinity') or abs(p_target_balance) >= 1000000000000 or p_target_balance <> round(p_target_balance,2)) then
  raise exception 'account_balance_invalid' using errcode = '22023', detail = 'account_balance_invalid';
 end if;
 if length(p_adjustment_note) > 2000 then
  raise exception 'account_adjustment_note_invalid' using errcode = '22023', detail = 'account_adjustment_note_invalid';
 end if;
 -- 与既有账户资料 RPC 保持锁定顺序，资料更新取得账户行锁后再读取最新余额。
 perform public.update_account_with_holders(p_ledger_id,p_account_id,p_name,p_type,p_currency,p_holder_user_ids,p_placeholder_id);
 if p_website_url is not null then
  update public.account
  set website_url = nullif(p_website_url, ''), icon_url = nullif(p_icon_url, '')
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 -- 不传（null）时保留原值，API 等只改其他资料的调用不会清空。
 if p_card_last_digits is not null then
  update public.account
  set card_last_digits = p_card_last_digits
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 -- 停用状态同样不传（null）时保留原值。
 if p_is_disabled is not null then
  update public.account
  set is_disabled = p_is_disabled
  where id = p_account_id and ledger_id = p_ledger_id;
 end if;
 select current_balance into strict v_balance from public.account where id=p_account_id and ledger_id=p_ledger_id for update;
 v_delta := p_target_balance - v_balance;
 if v_delta is not null and v_delta <> 0 then
  if abs(v_delta) >= 1000000000000 then
   raise exception 'account_balance_invalid' using errcode = '22023', detail = 'account_balance_invalid';
  end if;
  insert into public.transaction_record(ledger_id,type,transaction_at,note,created_by,updated_by)
  values(p_ledger_id,'balance_adjustment',now(),nullif(btrim(p_adjustment_note),''),v_user_id,v_user_id)
  returning id into v_record_id;
  insert into public.transaction_item(ledger_id,transaction_record_id,account_id,amount,balance_delta,created_by,updated_by)
  values(p_ledger_id,v_record_id,p_account_id,abs(v_delta),v_delta,v_user_id,v_user_id);
  perform public.apply_account_balance_delta(p_ledger_id,p_account_id,v_delta,v_user_id);
 end if;
 return p_account_id;
end;
$$;


ALTER FUNCTION "public"."update_account_with_balance_adjustment"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_target_balance" numeric, "p_adjustment_note" "text", "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[], "p_is_disabled" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_account_with_holders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[] DEFAULT '{}'::"uuid"[], "p_placeholder_id" "uuid" DEFAULT NULL::"uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid;
    v_old_placeholder_id uuid;
    v_current_placeholder_id uuid;
    v_updated_account_id uuid;
    v_holder_user_ids uuid[];
    v_active_holder_user_ids uuid[];
begin
    v_user_id = auth.uid();

    v_old_placeholder_id := public.lock_account_holder_placeholders(p_ledger_id, p_account_id, p_placeholder_id);

    select coalesce(array_agg(distinct holder_user_id), '{}'::uuid[])
    into v_holder_user_ids
    from unnest(coalesce(p_holder_user_ids, '{}'::uuid[])) as holder_user_ids(holder_user_id);

    if cardinality(v_holder_user_ids) > 1 then
        raise exception 'account can have at most one holder';
    end if;

    if p_placeholder_id is not null and cardinality(v_holder_user_ids) > 0 then
        raise exception 'account_holder_identity_invalid' using errcode = '22023', detail = 'account_holder_identity_invalid';
    end if;

    if cardinality(v_holder_user_ids) > 0 then
        with locked_active_holders as (
            select lm.user_id
            from public.ledger_member lm
            join public.app_user au
              on au.id = lm.user_id
            where lm.ledger_id = p_ledger_id
              and lm.user_id = any(v_holder_user_ids)
              and lm.status = 'active'
              and au.status = 'active'
            for update of lm
        )
        select coalesce(array_agg(user_id), '{}'::uuid[])
        into v_active_holder_user_ids
        from locked_active_holders;

        if cardinality(v_active_holder_user_ids) <> cardinality(v_holder_user_ids) then
            raise exception 'account holders must be active ledger members';
        end if;
    end if;

    perform 1 from public.account where id = p_account_id and ledger_id = p_ledger_id for update;
    select placeholder_id into v_current_placeholder_id from public.account_holder
    where account_id = p_account_id and ledger_id = p_ledger_id;
    if v_current_placeholder_id is distinct from v_old_placeholder_id then
        raise exception 'account_holder_changed' using errcode = '40001', detail = 'account_holder_changed';
    end if;

    update public.account
    set
        name = p_name,
        type = p_type,
        currency = p_currency,
        updated_by = v_user_id
    where id = p_account_id
      and ledger_id = p_ledger_id
      and is_archived = false
    returning id into v_updated_account_id;

    if v_updated_account_id is null then
        raise exception 'account not found';
    end if;

    -- 三态显式比较，空用户列不会使旧占位漏删；相同身份保留原持有行。
    -- #808：提交「无持有人」时保留非活跃成员（成员非 active 或账号非 active）的持有行，
    -- 表单不能取消这类持有人；提交新的成员或占位时照常替换，保持单持有人。
    delete from public.account_holder h
    where h.ledger_id = p_ledger_id and h.account_id = p_account_id
      and not (
          (p_placeholder_id is not null and h.placeholder_id is not distinct from p_placeholder_id)
          or (p_placeholder_id is null and h.user_id is not null and h.user_id = any(v_holder_user_ids))
      )
      and not (
          p_placeholder_id is null
          and cardinality(v_holder_user_ids) = 0
          and h.user_id is not null
          and not exists (
              select 1
              from public.ledger_member lm
              join public.app_user au
                on au.id = lm.user_id
              where lm.ledger_id = p_ledger_id
                and lm.user_id = h.user_id
                and lm.status = 'active'
                and au.status = 'active'
          )
      );

    if cardinality(v_holder_user_ids) > 0 then
        insert into public.account_holder (
            ledger_id,
            account_id,
            user_id,
            role,
            created_by,
            updated_by
        )
        select
            p_ledger_id,
            p_account_id,
            holder_user_id,
            'owner',
            v_user_id,
            v_user_id
        from unnest(v_holder_user_ids) as holder_user_ids(holder_user_id)
        on conflict (account_id, user_id)
        do update set
            role = excluded.role,
            updated_by = excluded.updated_by;
    end if;

    if p_placeholder_id is not null then
        insert into public.account_holder (ledger_id, account_id, placeholder_id, role, created_by, updated_by)
        values (p_ledger_id, p_account_id, p_placeholder_id, 'owner', v_user_id, v_user_id)
        on conflict (account_id) do update set role = excluded.role, updated_by = excluded.updated_by;
    end if;

    return v_updated_account_id;
end;
$$;


ALTER FUNCTION "public"."update_account_with_holders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
 if auth.uid() is null then
  raise exception 'not_authenticated' using errcode='28000', detail='not_authenticated';
 end if;
 perform 1 from public.transaction_record where id=p_transaction_record_id and ledger_id=p_ledger_id and type='balance_adjustment' and status='active' for update;
 if not found then
  raise exception 'transaction_not_found' using errcode='22023', detail='transaction_not_found';
 end if;
 if not public.current_user_can_mutate_transaction(p_ledger_id,p_transaction_record_id) then
  raise exception 'ledger_forbidden' using errcode='42501', detail='ledger_forbidden';
 end if;
 if p_transaction_at is null or not isfinite(p_transaction_at) then
  raise exception 'transaction_at_invalid' using errcode='22023', detail='transaction_at_invalid';
 end if;
 if length(p_note)>2000 then
  raise exception 'note_too_long' using errcode='22023', detail='note_too_long';
 end if;
 update public.transaction_record set transaction_at=p_transaction_at,note=nullif(btrim(p_note),''),updated_by=auth.uid()
 where id=p_transaction_record_id and ledger_id=p_ledger_id;
 return p_transaction_record_id;
end;
$$;


ALTER FUNCTION "public"."update_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_current_user_display_name"("p_display_name" "text", "p_sync_ledger_ids" "uuid"[] DEFAULT '{}'::"uuid"[]) RETURNS TABLE("ledger_id" "uuid", "ledger_name" "text", "error_code" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
#variable_conflict use_column
declare
    v_user_id uuid := auth.uid();
    v_display_name text;
    v_previous_display_name text;
    v_sync_ledger_ids uuid[];
    v_active_ledger_ids uuid[];
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    if p_display_name is null or btrim(p_display_name) = '' then
        raise exception 'display_name_required'
            using errcode = '22023', detail = 'display_name_required';
    end if;

    if length(btrim(p_display_name)) > 100 then
        raise exception 'display_name_too_long'
            using errcode = '22023', detail = 'display_name_too_long';
    end if;

    v_display_name := btrim(p_display_name);

    select coalesce(array_agg(distinct input.id), '{}'::uuid[])
      into v_sync_ledger_ids
      from unnest(coalesce(p_sync_ledger_ids, '{}'::uuid[])) as input(id)
     where input.id is not null;

    -- 锁顺序与 update_ledger_member_settings 一致：账本 → 成员；多个账本按 ID 排序加锁。
    select coalesce(array_agg(locked.id order by locked.id), '{}'::uuid[])
      into v_active_ledger_ids
      from (
          select l.id
            from public.ledger l
           where l.is_archived = false
             and exists (
                 select 1
                   from public.ledger_member lm
                  where lm.ledger_id = l.id
                    and lm.user_id = v_user_id
                    and lm.status = 'active'
             )
           order by l.id
           for update of l
      ) locked;

    perform 1
      from public.ledger_member lm
     where lm.ledger_id = any(v_active_ledger_ids)
       and lm.user_id = v_user_id
       and lm.status = 'active'
     order by lm.ledger_id
     for update of lm;

    select au.display_name
      into v_previous_display_name
      from public.app_user au
     where au.id = v_user_id
       and au.status = 'active'
     for update;

    if not found then
        raise exception 'user_inactive'
            using errcode = '42501', detail = 'user_inactive';
    end if;

    -- 客户端提交的账本必须全部在当前用户的 active 账本范围内。
    if exists (
        select 1
          from unnest(v_sync_ledger_ids) as sync(id)
         where not (sync.id = any(v_active_ledger_ids))
    ) then
        raise exception 'ledger_permission_denied'
            using errcode = '42501', detail = 'ledger_permission_denied';
    end if;

    -- 冲突检查：只要有一个勾选账本冲突就不写入，返回全部冲突账本。
    return query
    select l.id, l.name, 'display_name_placeholder_conflict'::text
      from public.ledger l
      left join public.ledger_member_display_setting lds
        on lds.ledger_id = l.id
       and lds.user_id = v_user_id
     where l.id = any(v_sync_ledger_ids)
       and v_display_name collate "C" is distinct from
           coalesce(nullif(btrim(lds.display_name), ''), btrim(v_previous_display_name)) collate "C"
       and exists (
           select 1
             from public.ledger_placeholder_member p
            where p.ledger_id = l.id
              and p.claimed_by is null
              and p.display_name collate "C" = v_display_name collate "C"
       )
     order by l.id;

    if found then
        return;
    end if;

    -- 勾选账本：账本内昵称更新为新昵称，保留个性色。
    -- 显示设置行正常情况下已由成员加入 trigger 建立，这里的 insert 只是兜底。
    insert into public.ledger_member_display_setting (
        ledger_id,
        user_id,
        display_name,
        display_color,
        created_by,
        updated_by
    )
    select
        synced.id,
        v_user_id,
        v_display_name,
        public.get_next_ledger_member_display_color(synced.id),
        v_user_id,
        v_user_id
      from unnest(v_sync_ledger_ids) as synced(id)
     order by synced.id
    on conflict on constraint ledger_member_display_setting_unique do update set
        display_name = excluded.display_name,
        updated_by = v_user_id;

    update public.app_user
       set display_name = v_display_name,
           updated_by = v_user_id
     where id = v_user_id;
end;
$$;


ALTER FUNCTION "public"."update_current_user_display_name"("p_display_name" "text", "p_sync_ledger_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_ledger_member_settings"("p_ledger_id" "uuid", "p_member_user_id" "uuid", "p_display_name" "text", "p_display_color" "text", "p_role" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_actor_id uuid;
    v_actor_role text;
    v_current_role text;
    v_can_manage_member boolean;
    v_display_name text;
    v_current_display_name text;
begin
    v_actor_id = auth.uid();

    if v_actor_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;

    select lm.role
      into v_actor_role
      from public.ledger_member lm
      join public.app_user au
        on au.id = lm.user_id
     where lm.ledger_id = p_ledger_id
       and lm.user_id = v_actor_id
       and lm.status = 'active'
       and au.status = 'active';

    if not found then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    v_can_manage_member = v_actor_role in ('owner', 'admin');

    if not v_can_manage_member and v_actor_id <> p_member_user_id then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    if p_display_name is null or btrim(p_display_name) = '' then
        raise exception 'display_name_required'
            using errcode = '22023', detail = 'display_name_required';
    end if;

    if length(btrim(p_display_name)) > 100 then
        raise exception 'display_name_too_long'
            using errcode = '22023', detail = 'display_name_too_long';
    end if;

    if p_display_color not in (
        'jade',
        'aqua',
        'sky',
        'indigo',
        'lavender',
        'magenta',
        'sakura',
        'rose',
        'amber',
        'lime'
    ) then
        raise exception 'display_color_invalid'
            using errcode = '22023', detail = 'display_color_invalid';
    end if;

    if p_role not in ('owner', 'admin', 'member', 'viewer') then
        raise exception 'role_invalid'
            using errcode = '22023', detail = 'role_invalid';
    end if;

    v_display_name = btrim(p_display_name);

    -- #811：锁顺序为账本 → 成员，与待邀请成员管理 RPC 一致，
    -- 使「新建待邀请成员」与「成员改名」的同名检查串行化。
    perform 1
      from public.ledger l
     where l.id = p_ledger_id
     for update;

    select lm.role
      into v_current_role
      from public.ledger_member lm
      join public.app_user au
        on au.id = lm.user_id
     where lm.ledger_id = p_ledger_id
       and lm.user_id = p_member_user_id
       and lm.status = 'active'
       and au.status = 'active'
     for update of lm;

    if not found then
        raise exception 'member_not_found'
            using errcode = '22023', detail = 'member_not_found';
    end if;

    if not v_can_manage_member and p_role <> v_current_role then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    -- 所有者权限转移需要单独设计，避免误操作导致无 owner 或多 owner。
    if (v_current_role = 'owner' and p_role <> 'owner')
       or (v_current_role <> 'owner' and p_role = 'owner') then
        raise exception 'role_invalid'
            using errcode = '22023', detail = 'role_invalid';
    end if;

    -- #811：名字有变化时，不能改成同账本未认领待邀请成员的名字。
    -- 名字不变（只改颜色或角色）时不检查，已有的重名数据不影响保存。
    select coalesce(nullif(btrim(lds.display_name), ''), btrim(au.display_name))
      into v_current_display_name
      from public.app_user au
      left join public.ledger_member_display_setting lds
        on lds.ledger_id = p_ledger_id
       and lds.user_id = au.id
     where au.id = p_member_user_id;

    if v_display_name collate "C" is distinct from v_current_display_name collate "C"
       and exists (
           select 1
           from public.ledger_placeholder_member p
           where p.ledger_id = p_ledger_id
             and p.claimed_by is null
             and p.display_name collate "C" = v_display_name collate "C"
       ) then
        raise exception 'display_name_placeholder_conflict'
            using errcode = '23505', detail = 'display_name_placeholder_conflict';
    end if;

    insert into public.ledger_member_display_setting (
        ledger_id,
        user_id,
        display_name,
        display_color,
        created_by,
        updated_by
    ) values (
        p_ledger_id,
        p_member_user_id,
        v_display_name,
        p_display_color,
        v_actor_id,
        v_actor_id
    )
    on conflict (ledger_id, user_id)
    do update set
        display_name = excluded.display_name,
        display_color = excluded.display_color,
        updated_by = v_actor_id;

    if v_can_manage_member and p_role <> v_current_role then
        perform set_config('app.allow_ledger_member_role_change', 'on', true);

        update public.ledger_member
           set role = p_role,
               updated_by = v_actor_id
         where ledger_id = p_ledger_id
           and user_id = p_member_user_id
           and status = 'active';

        perform set_config('app.allow_ledger_member_role_change', 'off', true);
    end if;
end;
$$;


ALTER FUNCTION "public"."update_ledger_member_settings"("p_ledger_id" "uuid", "p_member_user_id" "uuid", "p_display_name" "text", "p_display_color" "text", "p_role" "text") OWNER TO "postgres";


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


ALTER FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_sibling_items" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_attachment_ids" "uuid"[], "p_sibling_items" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform public.update_linked_transaction_edit(
        p_ledger_id, p_transaction_record_id, p_transaction_at,
        p_merchant_id, p_note, p_item_updates,
        p_payments, p_expected_record_updated_at, p_sibling_items
    );
    if p_attachment_ids is not null then
        perform public.sync_transaction_attachments(
            p_ledger_id, p_transaction_record_id, p_attachment_ids
        );
    end if;
end;
$$;


ALTER FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_attachment_ids" "uuid"[], "p_sibling_items" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_linked_transaction_item"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if auth.uid() is null then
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

    perform 1
    from public.ledger ledger_row
    where ledger_row.id = p_ledger_id
    for update;

    perform 1
    from public.transaction_record record_row
    where record_row.ledger_id = p_ledger_id
      and record_row.id in (
          select p_transaction_record_id
          union
          select target_item.transaction_record_id
          from public.transaction_item_reimbursement_link reimbursement_link
          join public.transaction_item target_item
            on target_item.id = reimbursement_link.target_expense_item_id
           and target_item.ledger_id = reimbursement_link.ledger_id
          where reimbursement_link.ledger_id = p_ledger_id
            and reimbursement_link.reimbursement_income_item_id =
                p_transaction_item_id
          union
          select reimbursement_income.transaction_record_id
          from public.transaction_item_reimbursement_link reimbursement_link
          join public.transaction_item reimbursement_income
            on reimbursement_income.id =
               reimbursement_link.reimbursement_income_item_id
           and reimbursement_income.ledger_id = reimbursement_link.ledger_id
          where reimbursement_link.ledger_id = p_ledger_id
            and reimbursement_link.target_expense_item_id =
                p_transaction_item_id
          union
          select refunded_item.transaction_record_id
          from public.transaction_item_refund_link refund_link
          join public.transaction_item refunded_item
            on refunded_item.id = refund_link.refunded_item_id
           and refunded_item.ledger_id = refund_link.ledger_id
          where refund_link.ledger_id = p_ledger_id
            and refund_link.refund_income_item_id = p_transaction_item_id
          union
          select refund_income.transaction_record_id
          from public.transaction_item_refund_link refund_link
          join public.transaction_item refund_income
            on refund_income.id = refund_link.refund_income_item_id
           and refund_income.ledger_id = refund_link.ledger_id
          where refund_link.ledger_id = p_ledger_id
            and refund_link.refunded_item_id = p_transaction_item_id
      )
    order by record_row.id
    for update;

    -- 余额与账户锁由记录级的付款明细替换处理（update_linked_transaction_edit）。
    perform public.update_linked_transaction_item_locked_impl(
        p_ledger_id,
        p_transaction_record_id,
        p_transaction_item_id,
        p_expected_updated_at,
        p_amount,
        p_category_id
    );
end;
$$;


ALTER FUNCTION "public"."update_linked_transaction_item"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_linked_transaction_item_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_item public.transaction_item;
    v_category_type text;
    v_reimbursement_target_id uuid;
    v_refund_target_id uuid;
    v_is_reimbursement_target boolean;
    v_is_refund_target boolean;
    v_is_reimbursement_income boolean;
    v_is_refund_income boolean;
    v_related_item_ids uuid[] := array[]::uuid[];
    v_previous_income_link_edit_flow text :=
        current_setting('kuranote.income_link_edit_flow', true);
    v_previous_reimbursement_link_flow text :=
        current_setting('kuranote.reimbursement_link_flow', true);
begin
    if v_user_id is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    if p_expected_updated_at is null then
        raise exception 'transaction_item_version_conflict'
            using errcode = 'P0001', detail = 'transaction_item_version_conflict';
    end if;

    if p_amount is null or p_amount < 0 or p_amount <> round(p_amount, 2) then
        raise exception 'amount_invalid'
            using errcode = '22023', detail = 'amount_invalid';
    end if;

    perform 1
    from public.ledger l
    where l.id = p_ledger_id
    for update;

    select link.target_expense_item_id
    into v_reimbursement_target_id
    from public.transaction_item_reimbursement_link link
    where link.ledger_id = p_ledger_id
      and link.reimbursement_income_item_id = p_transaction_item_id;
    v_is_reimbursement_income := found;

    select link.refunded_item_id
    into v_refund_target_id
    from public.transaction_item_refund_link link
    where link.ledger_id = p_ledger_id
      and link.refund_income_item_id = p_transaction_item_id;
    v_is_refund_income := found;

    select exists (
        select 1
        from public.transaction_item_reimbursement_link link
        where link.ledger_id = p_ledger_id
          and link.target_expense_item_id = p_transaction_item_id
    ) into v_is_reimbursement_target;

    select exists (
        select 1
        from public.transaction_item_refund_link link
        where link.ledger_id = p_ledger_id
          and link.refunded_item_id = p_transaction_item_id
    ) into v_is_refund_target;

    v_related_item_ids := array[p_transaction_item_id]::uuid[];
    if v_reimbursement_target_id is not null then
        v_related_item_ids := array_append(v_related_item_ids, v_reimbursement_target_id);
    end if;
    if v_refund_target_id is not null then
        v_related_item_ids := array_append(v_related_item_ids, v_refund_target_id);
    end if;

    perform 1
    from public.transaction_item item
    where item.ledger_id = p_ledger_id
      and item.id = any(v_related_item_ids)
    order by item.id
    for update;

    select item.*
    into v_item
    from public.transaction_item item
    join public.transaction_record record
      on record.id = item.transaction_record_id
     and record.ledger_id = item.ledger_id
     and record.status = 'active'
    where item.ledger_id = p_ledger_id
      and item.id = p_transaction_item_id
      and item.transaction_record_id = p_transaction_record_id;

    if not found then
        raise exception 'transaction_not_found'
            using errcode = '22023', detail = 'transaction_not_found';
    end if;

    if v_item.updated_at is distinct from p_expected_updated_at then
        raise exception 'transaction_item_version_conflict'
            using errcode = 'P0001', detail = 'transaction_item_version_conflict';
    end if;

    if not (
        v_item.special_status is not null
        or v_is_reimbursement_target
        or v_is_refund_target
        or v_is_reimbursement_income
        or v_is_refund_income
    ) then
        raise exception 'linked_transaction_edit_forbidden'
            using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
    end if;

    select c.type
    into v_category_type
    from public.category c
    where c.id = p_category_id
      and c.ledger_id = p_ledger_id
      and c.is_archived = false
      and c.parent_id is not null;

    if v_category_type is null then
        raise exception 'category_invalid'
            using errcode = '22023', detail = 'category_invalid';
    end if;

    if (v_item.special_status is not null
        or v_is_reimbursement_target
        or v_is_refund_target)
       and v_category_type is distinct from 'expense' then
        raise exception 'special_status_invalid'
            using errcode = '22023', detail = 'special_status_invalid';
    end if;

    if (v_is_reimbursement_income or v_is_refund_income)
       and v_category_type is distinct from 'income' then
        raise exception 'income_link_category_invalid'
            using errcode = '22023', detail = 'income_link_category_invalid';
    end if;

    -- 退款 / 报销都只要求同币种（#899），由付款明细的记录级延迟校验保证。
    perform set_config('kuranote.income_link_edit_flow', 'on', true);
    perform set_config('kuranote.reimbursement_link_flow', 'on', true);

    update public.transaction_item item
    set category_id = p_category_id,
        amount = p_amount,
        updated_by = v_user_id,
        updated_at = now()
    where item.ledger_id = p_ledger_id
      and item.id = p_transaction_item_id;

    if v_is_reimbursement_income then
        update public.transaction_item_reimbursement_link link
        set reimbursement_amount = p_amount
        where link.ledger_id = p_ledger_id
          and link.reimbursement_income_item_id = p_transaction_item_id;
    elsif v_is_refund_income then
        update public.transaction_item_refund_link link
        set refund_amount = p_amount
        where link.ledger_id = p_ledger_id
          and link.refund_income_item_id = p_transaction_item_id;
    else
        -- 母项只改 base amount；关联行完全不动，只重算派生状态。
        perform public.recalculate_transaction_item_settlement_status(
            p_ledger_id,
            p_transaction_item_id
        );
    end if;

    perform set_config(
        'kuranote.reimbursement_link_flow',
        coalesce(v_previous_reimbursement_link_flow, 'off'),
        true
    );
    perform set_config(
        'kuranote.income_link_edit_flow',
        coalesce(v_previous_income_link_edit_flow, 'off'),
        true
    );
end;
$$;


ALTER FUNCTION "public"."update_linked_transaction_item_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_merchant_with_tags"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_archived_alias_ids" "uuid"[], "p_preferred_alias" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_tag_count integer := coalesce(cardinality(p_tag_ids), 0);
    v_added_count integer := coalesce(cardinality(p_added_aliases), 0);
    v_archived_count integer := coalesce(cardinality(p_archived_alias_ids), 0);
    v_preferred_alias_id uuid;
begin
    if v_user_id is null then
        raise exception 'auth_required'
            using errcode = '42501', detail = 'auth_required';
    end if;
    if p_ledger_id is null or not public.current_user_can_manage_ledger(p_ledger_id) then
        raise exception 'permission_denied'
            using errcode = '42501', detail = 'permission_denied';
    end if;

    -- 锁住商家主行，序列化同一商家的并发写入和显示名切换。
    perform 1 from public.merchant m
    where m.id = p_merchant_id
      and m.ledger_id = p_ledger_id
      and m.is_archived = false
    for update;
    if not found then return false; end if;

    if p_tag_ids is null
       or v_tag_count > 100
       or exists (select 1 from unnest(p_tag_ids) ids(id) where id is null)
       or (select count(distinct id) from unnest(p_tag_ids) ids(id)) <> v_tag_count
       or (select count(*) from public.merchant_tags mt
           where mt.ledger_id = p_ledger_id and not mt.is_archived
             and mt.id = any(p_tag_ids)) <> v_tag_count then
        raise exception 'merchant_tags_invalid'
            using errcode = '22023', detail = 'merchant_tags_invalid';
    end if;

    if p_added_aliases is null
       or p_archived_alias_ids is null
       or v_added_count > 100
       or v_archived_count > 100
       or exists (
           select 1 from unnest(p_added_aliases) names(alias)
           where alias is null or length(btrim(alias)) not between 1 and 100
              or lower(btrim(alias)) = lower(btrim(p_name))
       )
       or (select count(distinct lower(btrim(alias)))
           from unnest(p_added_aliases) names(alias)) <> v_added_count then
        raise exception 'merchant_alias_invalid'
            using errcode = '22023', detail = 'merchant_alias_invalid';
    end if;

    if exists (select 1 from unnest(p_archived_alias_ids) ids(id) where id is null)
       or (select count(distinct id) from unnest(p_archived_alias_ids) ids(id)) <> v_archived_count
       or (select count(*) from public.merchant_alias ma
           where ma.merchant_id = p_merchant_id and not ma.is_archived
             and ma.id = any(p_archived_alias_ids)) <> v_archived_count then
        raise exception 'merchant_alias_invalid'
            using errcode = '22023', detail = 'merchant_alias_invalid';
    end if;

    if exists (
        select 1 from unnest(p_added_aliases) names(alias)
        join public.merchant_alias ma
          on ma.merchant_id = p_merchant_id
         and not ma.is_archived
         and ma.id <> all(p_archived_alias_ids)
         and lower(ma.alias) = lower(btrim(names.alias))
    ) then
        raise exception 'merchant_alias_duplicate'
            using errcode = '22023', detail = 'merchant_alias_duplicate';
    end if;

    if p_preferred_alias is not null
       and (length(btrim(p_preferred_alias)) not between 1 and 100
            or not (
                exists (
                    select 1 from public.merchant_alias ma
                    where ma.merchant_id = p_merchant_id
                      and not ma.is_archived
                      and ma.id <> all(p_archived_alias_ids)
                      and lower(ma.alias) = lower(btrim(p_preferred_alias))
                )
                or exists (
                    select 1 from unnest(p_added_aliases) names(alias)
                    where lower(btrim(alias)) = lower(btrim(p_preferred_alias))
                )
            )) then
        raise exception 'merchant_preferred_invalid'
            using errcode = '22023', detail = 'merchant_preferred_invalid';
    end if;

    update public.merchant m
    set name = p_name,
        website_url = p_website_url,
        icon_url = p_icon_url,
        note = p_note,
        updated_by = v_user_id
    where m.id = p_merchant_id;

    delete from public.merchant_tag_links mtl
    where mtl.merchant_id = p_merchant_id;
    insert into public.merchant_tag_links (merchant_id, tag_id)
    select p_merchant_id, id from unnest(p_tag_ids) ids(id);

    update public.merchant_alias ma
    set is_archived = true,
        archived_at = now(),
        archived_by = v_user_id,
        is_preferred = false,
        updated_by = v_user_id
    where ma.merchant_id = p_merchant_id
      and ma.id = any(p_archived_alias_ids)
      and not ma.is_archived;

    insert into public.merchant_alias (merchant_id, alias, sort_order, created_by, updated_by)
    select p_merchant_id, btrim(alias), 0, v_user_id, v_user_id
    from unnest(p_added_aliases) names(alias);

    -- 必须先清掉旧的首选位，保证部分唯一索引在并发下始终成立。
    update public.merchant_alias ma
    set is_preferred = false, updated_by = v_user_id
    where ma.merchant_id = p_merchant_id
      and not ma.is_archived
      and ma.is_preferred;

    if p_preferred_alias is not null then
        select ma.id into v_preferred_alias_id
        from public.merchant_alias ma
        where ma.merchant_id = p_merchant_id
          and not ma.is_archived
          and lower(ma.alias) = lower(btrim(p_preferred_alias))
        limit 1;

        if v_preferred_alias_id is null then
            raise exception 'merchant_preferred_invalid'
                using errcode = '22023', detail = 'merchant_preferred_invalid';
        end if;

        update public.merchant_alias
        set is_preferred = true, updated_by = v_user_id
        where id = v_preferred_alias_id;
    end if;

    return true;
end;
$$;


ALTER FUNCTION "public"."update_merchant_with_tags"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_archived_alias_ids" "uuid"[], "p_preferred_alias" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."update_merchant_with_tags"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_archived_alias_ids" "uuid"[], "p_preferred_alias" "text") IS '同事务更新商家基础资料、分类、别名及显示名，锁定商家行防止并发破坏首选别名唯一约束。';



CREATE OR REPLACE FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_requires_link_lock boolean := p_type = 'income';
begin
    if v_user_id is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    if not v_requires_link_lock and jsonb_typeof(p_items) = 'array' then
        select exists (
            select 1
            from jsonb_array_elements(p_items) item
            where nullif(item ->> 'reimbursementItemId', '') is not null
               or nullif(item ->> 'refundedItemId', '') is not null
               or nullif(item ->> 'specialStatus', '') is not null
        )
        into v_requires_link_lock;
    end if;

    if v_requires_link_lock then
        perform 1
        from public.ledger l
        where l.id = p_ledger_id
        for update;
    end if;

    return public.update_transaction_locked_impl(
        p_ledger_id,
        p_transaction_record_id,
        p_type,
        p_transaction_at,
        p_items,
        p_payments,
        p_merchant_id,
        p_note
    );
end;
$$;


ALTER FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_record_id uuid;
begin
    v_record_id := public.update_transaction(
        p_ledger_id, p_transaction_record_id, p_type,
        p_transaction_at, p_items, p_payments, p_merchant_id, p_note
    );
    if p_attachment_ids is not null then
        perform public.sync_transaction_attachments(p_ledger_id, v_record_id, p_attachment_ids);
    end if;
    return v_record_id;
end;
$$;


ALTER FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) OWNER TO "postgres";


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


ALTER FUNCTION "public"."update_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text" DEFAULT NULL::"text", "p_to_amount" numeric DEFAULT NULL::numeric, "p_fee_amount" numeric DEFAULT NULL::numeric) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_record public.transaction_record;
    v_old_from_account_id uuid;
    v_old_to_account_id uuid;
    v_old_amount numeric(14,2);
    v_old_to_amount numeric(14,2);
    v_old_fee_amount numeric(14,2);
    v_all_account_ids uuid[];
    v_from_account public.account;
    v_to_account public.account;
    v_effective_to_amount numeric;
    v_locked_account public.account;
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    if p_transaction_at is null then
        raise exception 'transaction_at_invalid' using errcode = '22023';
    end if;

    if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
        raise exception 'amount_invalid' using errcode = '22023';
    end if;

    if p_from_account_id = p_to_account_id then
        raise exception 'transfer_account_invalid' using errcode = '22023';
    end if;

    select *
    into v_record
    from public.transaction_record tr
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type = 'transfer'
    for update;

    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    if not public.transfer_items_consistent(p_ledger_id, p_transaction_record_id) then
        raise exception 'transfer_items_invalid' using errcode = '22023';
    end if;

    select account_id, amount
    into v_old_from_account_id, v_old_amount
    from public.transaction_item ti
    where ti.transaction_record_id = p_transaction_record_id
      and ti.ledger_id = p_ledger_id
      and ti.category_id is null
      and ti.balance_delta < 0;

    select coalesce(sum(ti.amount),0) into v_old_fee_amount
    from public.transaction_item ti where ti.transaction_record_id=p_transaction_record_id
      and ti.ledger_id=p_ledger_id and ti.category_id is not null;

    select account_id, amount
    into v_old_to_account_id, v_old_to_amount
    from public.transaction_item ti
    where ti.transaction_record_id = p_transaction_record_id
      and ti.ledger_id = p_ledger_id
      and ti.category_id is null
      and ti.balance_delta > 0;

    v_all_account_ids := array(
        select distinct unnest(array[
            v_old_from_account_id,
            v_old_to_account_id,
            p_from_account_id,
            p_to_account_id
        ])
        order by 1
    );

    for v_locked_account in
        select *
        from public.account a
        where a.id = any(v_all_account_ids)
          and a.ledger_id = p_ledger_id
        order by a.id
        for update
    loop
        if v_locked_account.id = p_from_account_id then
            v_from_account := v_locked_account;
        end if;
        if v_locked_account.id = p_to_account_id then
            v_to_account := v_locked_account;
        end if;
    end loop;

    if v_from_account.id is null or v_from_account.is_archived then
        raise exception 'from_account_invalid' using errcode = '22023';
    end if;

    if v_to_account.id is null or v_to_account.is_archived then
        raise exception 'to_account_invalid' using errcode = '22023';
    end if;

    v_effective_to_amount := coalesce(
        p_to_amount,
        case when v_from_account.currency = v_to_account.currency then p_amount end
    );
    if not public.is_valid_transfer_amount(p_amount)
        or not public.is_valid_transfer_amount(v_effective_to_amount)
        or (v_from_account.currency = v_to_account.currency
            and p_amount <> v_effective_to_amount) then
        raise exception 'amount_invalid' using errcode = '22023', detail = 'amount_invalid';
    end if;

    if p_fee_amount is not null and (
        not public.is_valid_transfer_amount(p_fee_amount)
        or p_fee_amount <> round(p_fee_amount, public.transaction_currency_decimal_places(v_from_account.currency))
    ) then
        raise exception 'transfer_fee_amount_invalid' using errcode='22023', detail='transfer_fee_amount_invalid';
    end if;

    perform public.apply_account_balance_delta(p_ledger_id, v_old_from_account_id, v_old_amount + v_old_fee_amount, v_user_id);
    perform public.apply_account_balance_delta(p_ledger_id, v_old_to_account_id, -v_old_to_amount, v_user_id);

    delete from public.transaction_item ti
    where ti.transaction_record_id = p_transaction_record_id
      and ti.ledger_id = p_ledger_id;

    insert into public.transaction_item (
        ledger_id,
        transaction_record_id,
        account_id,
        category_id,
        amount,
        discount_amount,
        balance_delta,
        note,
        sort_order,
        created_by,
        updated_by
    ) values
    (
        p_ledger_id,
        p_transaction_record_id,
        p_from_account_id,
        null,
        p_amount,
        0,
        -p_amount,
        null,
        0,
        v_user_id,
        v_user_id
    ),
    (
        p_ledger_id,
        p_transaction_record_id,
        p_to_account_id,
        null,
        v_effective_to_amount,
        0,
        v_effective_to_amount,
        null,
        1,
        v_user_id,
        v_user_id
    );

    if p_fee_amount is not null then
        insert into public.transaction_item
          (ledger_id,transaction_record_id,account_id,category_id,amount,discount_amount,balance_delta,note,sort_order,created_by,updated_by)
        values (p_ledger_id,p_transaction_record_id,p_from_account_id,
          public.get_or_create_transfer_fee_category(p_ledger_id,v_user_id),
          p_fee_amount,0,-p_fee_amount,null,2,v_user_id,v_user_id);
    end if;

    perform public.apply_account_balance_delta(p_ledger_id, p_from_account_id, -(p_amount + coalesce(p_fee_amount,0)), v_user_id);
    perform public.apply_account_balance_delta(p_ledger_id, p_to_account_id, v_effective_to_amount, v_user_id);

    update public.transaction_record tr
    set
        transaction_at = p_transaction_at,
        note = p_note,
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id;

    return p_transaction_record_id;
end;
$$;


ALTER FUNCTION "public"."update_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."upsert_ledger_member_display_setting"("p_ledger_id" "uuid", "p_user_id" "uuid", "p_display_name" "text", "p_display_color" "text") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    insert into public.ledger_member_display_setting (
        ledger_id,
        user_id,
        display_name,
        display_color,
        created_by,
        updated_by
    ) values (
        p_ledger_id,
        p_user_id,
        btrim(p_display_name),
        btrim(p_display_color),
        p_user_id,
        p_user_id
    )
    on conflict (ledger_id, user_id)
    do update set
        display_name = excluded.display_name,
        display_color = excluded.display_color,
        updated_by = p_user_id;
end;
$$;


ALTER FUNCTION "public"."upsert_ledger_member_display_setting"("p_ledger_id" "uuid", "p_user_id" "uuid", "p_display_name" "text", "p_display_color" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_account_holder_active_member"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if tg_op = 'UPDATE' and (new.account_id is distinct from old.account_id
        or new.ledger_id is distinct from old.ledger_id) then
        raise exception 'account_holder_identity_immutable'
            using errcode = '23514', detail = 'account_holder_identity_immutable';
    end if;
    if (new.user_id is null) = (new.placeholder_id is null) then
        raise exception 'account_holder_identity_invalid'
            using errcode = '23514', detail = 'account_holder_identity_invalid';
    end if;
    if new.placeholder_id is not null then
        perform 1 from public.ledger_placeholder_member p
        where p.id = new.placeholder_id and p.ledger_id = new.ledger_id
          and p.claimed_by is null for update;
        if not found then
            raise exception 'placeholder_unavailable'
                using errcode = '23514', detail = 'placeholder_unavailable';
        end if;
    else
        perform 1 from public.ledger_member lm
        join public.app_user au on au.id = lm.user_id
        where lm.ledger_id = new.ledger_id and lm.user_id = new.user_id
          and lm.status = 'active' and au.status = 'active'
        for share of lm, au;
        if not found then
            raise exception 'account holder must be an active ledger member';
        end if;
    end if;
    return new;
end;
$$;


ALTER FUNCTION "public"."validate_account_holder_active_member"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_app_user_current_ledger"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if new.current_ledger_id is null then
        return new;
    end if;

    if not exists (
        select 1
        from public.ledger_member lm
        join public.ledger l
          on l.id = lm.ledger_id
        where lm.user_id = new.id
          and lm.ledger_id = new.current_ledger_id
          and lm.status = 'active'
          and l.is_archived = false
          and l.setup_status = 'completed'
    ) then
        raise exception 'current_ledger_id_invalid' using errcode = '42501';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_app_user_current_ledger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_budget_category"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if new.is_archived = false then
        if not exists (
            select 1
            from public.category c
            where c.id = new.category_id
              and c.ledger_id = new.ledger_id
              and c.is_archived = false
        ) then
            raise exception '预算不能引用不存在或已归档的分类';
        end if;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_budget_category"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_category_parent"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare
    v_parent_type text;
    v_parent_parent_id uuid;
    v_parent_is_archived boolean;
begin
    if new.parent_id is null then
        return new;
    end if;

    select
        c.type,
        c.parent_id,
        c.is_archived
    into
        v_parent_type,
        v_parent_parent_id,
        v_parent_is_archived
    from public.category c
    where c.id = new.parent_id
      and c.ledger_id = new.ledger_id;

    if not found then
        raise exception '父分类不存在或不属于同一账本';
    end if;

    if v_parent_parent_id is not null then
        raise exception '分类只允许大分类 / 小分类两级结构';
    end if;

    if v_parent_type <> new.type then
        raise exception '子分类类型必须与父分类类型一致';
    end if;

    if new.is_archived = false and v_parent_is_archived = true then
        raise exception '未归档子分类不能挂到已归档父分类下面';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_category_parent"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_income_system_category_link"("p_ledger_id" "uuid", "p_income_item_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_key text;
    v_type text;
    v_record_status text;
    v_has_refund boolean;
    v_has_reimbursement boolean;
begin
    select c.system_key, c.type, tr.status
    into v_key, v_type, v_record_status
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.ledger_id = p_ledger_id
      and ti.id = p_income_item_id;

    -- 作废交易保留历史明细，不强制其仍有有效链接。
    if not found or v_record_status <> 'active' then
        return;
    end if;

    select exists (
        select 1 from public.transaction_item_refund_link r
        where r.ledger_id = p_ledger_id
          and r.refund_income_item_id = p_income_item_id
    ) into v_has_refund;

    select exists (
        select 1 from public.transaction_item_reimbursement_link r
        where r.ledger_id = p_ledger_id
          and r.reimbursement_income_item_id = p_income_item_id
    ) into v_has_reimbursement;

    if (v_has_refund and (v_key is distinct from 'refund' or v_type <> 'income'))
       or (v_has_reimbursement and (v_key is distinct from 'reimbursement' or v_type <> 'income'))
       or (v_key = 'refund' and not v_has_refund)
       or (v_key = 'reimbursement' and not v_has_reimbursement)
       or (v_key = 'special_income') then
        raise exception 'income_link_category_invalid'
            using errcode = '22023', detail = 'income_link_category_invalid';
    end if;
end;
$$;


ALTER FUNCTION "public"."validate_income_system_category_link"("p_ledger_id" "uuid", "p_income_item_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_ledger_basic_info"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") RETURNS "void"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    if p_name is null or btrim(p_name) = '' then
        raise exception 'ledger_name_required'
            using errcode = '22023', detail = 'ledger_name_required';
    end if;

    if length(btrim(p_name)) > 100 then
        raise exception 'ledger_name_too_long'
            using errcode = '22023', detail = 'ledger_name_too_long';
    end if;

    if p_base_currency is null
       or upper(btrim(p_base_currency)) not in (
           'CNY', 'JPY', 'USD', 'EUR', 'GBP', 'KRW', 'THB'
       ) then
        raise exception 'currency_invalid'
            using errcode = '22023', detail = 'currency_invalid';
    end if;

    if p_display_name is null or btrim(p_display_name) = '' then
        raise exception 'display_name_required'
            using errcode = '22023', detail = 'display_name_required';
    end if;

    if length(btrim(p_display_name)) > 100 then
        raise exception 'display_name_too_long'
            using errcode = '22023', detail = 'display_name_too_long';
    end if;

    if p_display_color is null
       or btrim(p_display_color) not in (
           'jade',
           'aqua',
           'sky',
           'indigo',
           'lavender',
           'magenta',
           'sakura',
           'rose',
           'amber',
           'lime'
       ) then
        raise exception 'display_color_invalid'
            using errcode = '22023', detail = 'display_color_invalid';
    end if;
end;
$$;


ALTER FUNCTION "public"."validate_ledger_basic_info"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_ledger_member_display_setting_member"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
    perform 1
    from public.ledger_member lm
    join public.app_user au
      on au.id = lm.user_id
    where lm.ledger_id = new.ledger_id
      and lm.user_id = new.user_id
      and lm.status = 'active'
      and au.status = 'active'
    for update of lm;

    if not found then
        raise exception 'member display setting target must be an active ledger member';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_ledger_member_display_setting_member"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_ledger_setup_completion_payload"("p_payload" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $_$
begin
    if p_payload is null
       or jsonb_typeof(p_payload) <> 'object'
       or jsonb_typeof(p_payload -> 'accounts') is distinct from 'array'
       or jsonb_typeof(p_payload -> 'merchantTags') is distinct from 'array'
       or jsonb_typeof(p_payload -> 'merchants') is distinct from 'array'
       or jsonb_typeof(p_payload -> 'specialStatusEnabled') is distinct from 'boolean'
       or jsonb_typeof(p_payload -> 'multiAccountPaymentEnabled') is distinct from 'boolean'
       or jsonb_array_length(p_payload -> 'accounts') > 50
       or jsonb_array_length(p_payload -> 'merchantTags') > 50
       or jsonb_array_length(p_payload -> 'merchants') > 600 then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;

    -- 账户：类型枚举、名称长度、货币代码；同一类型内名称（忽略大小写）不重复。
    -- 持有人都相同；不同地区的候选名称不重叠，因此按类型 + 名称判重比 account_active_name_unique 更严格。
    if exists (
           select 1
           from jsonb_array_elements(p_payload -> 'accounts') a(v)
           where jsonb_typeof(a.v) <> 'object'
              or jsonb_typeof(a.v -> 'type') is distinct from 'string'
              or jsonb_typeof(a.v -> 'name') is distinct from 'string'
              or jsonb_typeof(a.v -> 'currency') is distinct from 'string'
              or a.v ->> 'type' not in ('cash', 'bank', 'credit_card', 'e_money')
              or a.v ->> 'currency' !~ '^[A-Z]{3}$'
              or length(btrim(a.v ->> 'name')) not between 1 and 100
       )
       or (
           select count(*)
           from (
               select distinct lower(btrim(a.v ->> 'name')), a.v ->> 'type'
               from jsonb_array_elements(p_payload -> 'accounts') a(v)
           ) distinct_accounts
       ) <> jsonb_array_length(p_payload -> 'accounts') then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;

    -- 商家标签：key / 名称 / icon 长度；key 与名称（忽略大小写）不重复。
    if exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchantTags') t(v)
           where jsonb_typeof(t.v) <> 'object'
              or jsonb_typeof(t.v -> 'key') is distinct from 'string'
              or jsonb_typeof(t.v -> 'name') is distinct from 'string'
              or jsonb_typeof(t.v -> 'icon') is distinct from 'string'
              or length(t.v ->> 'key') not between 1 and 100
              or length(btrim(t.v ->> 'name')) not between 1 and 100
              or length(t.v ->> 'icon') not between 1 and 32
       )
       or (
           select count(distinct t.v ->> 'key')
           from jsonb_array_elements(p_payload -> 'merchantTags') t(v)
       ) <> jsonb_array_length(p_payload -> 'merchantTags')
       or (
           select count(distinct lower(btrim(t.v ->> 'name')))
           from jsonb_array_elements(p_payload -> 'merchantTags') t(v)
       ) <> jsonb_array_length(p_payload -> 'merchantTags') then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;

    -- 商家：名称长度、官网 URL（https、长度）、头像地址、别名与标签引用；名称（忽略大小写）不重复。
    -- 头像地址（iconUrl）为 null，或必须是本项目 Storage 中该官网的头像公开地址：
    -- https://<Supabase 主机>/storage/v1/object/public/website-icons/<website_icon_object_key>，
    -- 与 buildStoredWebsiteIconUrl 一致（主机由部署环境决定，只校验路径）；无官网时只能为 null。
    if exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
           where jsonb_typeof(m.v) <> 'object'
              or jsonb_typeof(m.v -> 'name') is distinct from 'string'
              or length(btrim(m.v ->> 'name')) not between 1 and 100
              or jsonb_typeof(m.v -> 'websiteUrl') not in ('string', 'null')
              or (
                  jsonb_typeof(m.v -> 'websiteUrl') = 'string'
                  and (
                      m.v ->> 'websiteUrl' !~ '^https://'
                      or length(m.v ->> 'websiteUrl') > 2048
                  )
              )
              or jsonb_typeof(m.v -> 'iconUrl') not in ('string', 'null')
              or (
                  jsonb_typeof(m.v -> 'iconUrl') = 'string'
                  and not public.is_stored_website_icon_url(m.v ->> 'iconUrl', m.v ->> 'websiteUrl')
              )
              or jsonb_typeof(m.v -> 'tagKeys') is distinct from 'array'
              or jsonb_typeof(m.v -> 'aliases') is distinct from 'array'
              or jsonb_array_length(m.v -> 'tagKeys') > 20
              or jsonb_array_length(m.v -> 'aliases') > 20
       )
       or (
           select count(distinct lower(btrim(m.v ->> 'name')))
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
       ) <> jsonb_array_length(p_payload -> 'merchants') then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;

    -- 标签引用：必须是字符串、存在于 merchantTags 中，且同一商家内不重复。
    if exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
           cross join lateral jsonb_array_elements(m.v -> 'tagKeys') k(v)
           where jsonb_typeof(k.v) <> 'string'
              or not exists (
                  select 1
                  from jsonb_array_elements(p_payload -> 'merchantTags') t(v)
                  where t.v ->> 'key' = k.v #>> '{}'
              )
       )
       or exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
           where (
               select count(distinct k.v)
               from jsonb_array_elements(m.v -> 'tagKeys') k(v)
           ) <> jsonb_array_length(m.v -> 'tagKeys')
       ) then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;

    -- 别名：长度与 locale 符合 merchant_alias 的约束；同一商家内（忽略大小写）不重复。
    if exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
           cross join lateral jsonb_array_elements(m.v -> 'aliases') a(v)
           where jsonb_typeof(a.v) <> 'object'
              or jsonb_typeof(a.v -> 'alias') is distinct from 'string'
              or length(btrim(a.v ->> 'alias')) not between 1 and 100
              or jsonb_typeof(a.v -> 'locale') not in ('string', 'null')
              or (
                  jsonb_typeof(a.v -> 'locale') = 'string'
                  and length(btrim(a.v ->> 'locale')) not between 2 and 20
              )
       )
       or exists (
           select 1
           from jsonb_array_elements(p_payload -> 'merchants') m(v)
           where (
               select count(distinct lower(btrim(a.v ->> 'alias')))
               from jsonb_array_elements(m.v -> 'aliases') a(v)
           ) <> jsonb_array_length(m.v -> 'aliases')
       ) then
        raise exception 'ledger_setup_payload_invalid'
            using errcode = '22023', detail = 'ledger_setup_payload_invalid';
    end if;
end;
$_$;


ALTER FUNCTION "public"."validate_ledger_setup_completion_payload"("p_payload" "jsonb") OWNER TO "postgres";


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


ALTER FUNCTION "public"."validate_linked_transaction_item_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_merchant_tag_link_ledger"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_merchant_ledger_id uuid;
    v_tag_ledger_id uuid;
    v_merchant_archived boolean;
    v_tag_archived boolean;
begin
    select m.ledger_id, m.is_archived
      into v_merchant_ledger_id, v_merchant_archived
      from public.merchant m
     where m.id = new.merchant_id;

    select mt.ledger_id, mt.is_archived
      into v_tag_ledger_id, v_tag_archived
      from public.merchant_tags mt
     where mt.id = new.tag_id;

    if v_merchant_ledger_id is null
       or v_tag_ledger_id is null
       or v_merchant_ledger_id <> v_tag_ledger_id
       or v_merchant_archived
       or v_tag_archived then
        raise exception 'merchant_tag_link_invalid'
            using errcode = '22023', detail = 'merchant_tag_link_invalid';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_merchant_tag_link_ledger"() OWNER TO "postgres";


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


ALTER FUNCTION "public"."validate_transaction_item_category_shape"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_item_manually_settled"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_category_type text;
begin
    if new.manually_settled is true then
        select c.type
        into v_category_type
        from public.category c
        where c.id = new.category_id
          and c.ledger_id = new.ledger_id;

        if v_category_type is distinct from 'expense' then
            raise exception 'manual_settlement_expense_only'
                using errcode = '22023', detail = 'manual_settlement_expense_only';
        end if;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_transaction_item_manually_settled"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_item_reimbursement_link"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_target_category_type text;
    v_target_currency text;
    v_target_record_status text;
    v_target_special_status public.transaction_item_special_status;
    v_income_category_type text;
    v_income_currency text;
    v_income_record_status text;
    v_income_at timestamptz;
begin
    select c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id), tr.status, ti.special_status
    into
        v_target_category_type,
        v_target_currency,
        v_target_record_status,
        v_target_special_status
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.id = new.target_expense_item_id
      and ti.ledger_id = new.ledger_id;

    select c.type, public.transaction_record_currency(ti.ledger_id, ti.transaction_record_id), tr.status, tr.transaction_at
    into v_income_category_type, v_income_currency, v_income_record_status, v_income_at
    from public.transaction_item ti
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where ti.id = new.reimbursement_income_item_id
      and ti.ledger_id = new.ledger_id;

    if v_target_category_type is distinct from 'expense'
       or v_income_category_type is distinct from 'income'
       or v_target_record_status is distinct from 'active'
       or v_income_record_status is distinct from 'active'
       or v_target_special_status is null
       or v_target_special_status not in (
           'pending_reimbursement',
           'reimbursed',
           'reimbursement_surplus'
       ) then
        raise exception 'reimbursement_item_invalid'
            using errcode = '22023', detail = 'reimbursement_item_invalid';
    end if;

    if public.exchange_rate_on(v_income_currency, v_target_currency, public.transaction_record_local_date(v_income_at)) is null then
        raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
    end if;

    if exists (
        select 1
        from public.transaction_item_refund_link link
        where link.ledger_id = new.ledger_id
          and link.refund_income_item_id = new.reimbursement_income_item_id
    ) then
        raise exception 'income_link_conflict'
            using errcode = '22023', detail = 'income_link_conflict';
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_transaction_item_reimbursement_link"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_item_special_status"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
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


ALTER FUNCTION "public"."validate_transaction_item_special_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_record"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
    if new.status = 'active' and new.merchant_id is not null then
        if not exists (
            select 1
            from public.merchant m
            where m.id = new.merchant_id
              and m.ledger_id = new.ledger_id
              and m.is_archived = false
        ) then
            raise exception '记账记录不能引用不存在或已归档的商家';
        end if;
    end if;

    return new;
end;
$$;


ALTER FUNCTION "public"."validate_transaction_record"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_record_discount"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "public"."validate_transaction_record_discount"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_transaction_record_payments"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_record_ids uuid[];
    v_record_id uuid;
    v_record public.transaction_record;
    v_payment_count integer;
    v_payment_delta_total numeric;
    v_payment_currency_count integer;
    v_payments_all_outflow boolean;
    v_payments_all_inflow boolean;
    v_item_delta_total numeric;
    v_items_all_expense boolean;
    v_items_all_income boolean;
begin
    if tg_table_name = 'transaction_record' then
        v_record_ids := array[new.id];
    elsif tg_op = 'DELETE' then
        v_record_ids := array[old.transaction_record_id];
    elsif tg_op = 'UPDATE' then
        v_record_ids := array[old.transaction_record_id, new.transaction_record_id];
    else
        v_record_ids := array[new.transaction_record_id];
    end if;

    for v_record_id in select distinct unnest(v_record_ids)
    loop
        select * into v_record
        from public.transaction_record tr
        where tr.id = v_record_id;

        -- 记录已被删除（例如删除账本）时无需检查。
        continue when not found;

        select
            count(*)::integer,
            coalesce(sum(p.balance_delta), 0),
            count(distinct a.currency)::integer,
            bool_and(p.balance_delta = -p.amount),
            bool_and(p.balance_delta = p.amount)
        into
            v_payment_count,
            v_payment_delta_total,
            v_payment_currency_count,
            v_payments_all_outflow,
            v_payments_all_inflow
        from public.transaction_payment p
        join public.account a
          on a.id = p.account_id
         and a.ledger_id = p.ledger_id
        where p.transaction_record_id = v_record.id
          and p.ledger_id = v_record.ledger_id;

        if v_record.type <> 'normal' then
            if v_payment_count > 0 then
                raise exception 'payment_record_type_invalid'
                    using errcode = '22023', detail = 'payment_record_type_invalid';
            end if;
            continue;
        end if;

        if v_payment_count = 0 then
            if v_record.status = 'active' then
                raise exception 'payment_required'
                    using errcode = '22023', detail = 'payment_required';
            end if;
            continue;
        end if;

        select
            coalesce(sum(case when c.type = 'income' then ti.amount else -ti.amount end), 0),
            coalesce(bool_and(c.type is not distinct from 'expense'), false),
            coalesce(bool_and(c.type is not distinct from 'income'), false)
        into v_item_delta_total, v_items_all_expense, v_items_all_income
        from public.transaction_item ti
        left join public.category c
          on c.id = ti.category_id
         and c.ledger_id = ti.ledger_id
        where ti.transaction_record_id = v_record.id
          and ti.ledger_id = v_record.ledger_id;

        if v_payment_count > 1 and not (
            (v_items_all_expense and v_payments_all_outflow)
            or (v_items_all_income and v_payments_all_inflow)
        ) then
            raise exception 'payment_multi_account_not_allowed'
                using errcode = '22023', detail = 'payment_multi_account_not_allowed';
        end if;

        if v_payment_delta_total <> v_item_delta_total then
            raise exception 'payment_total_mismatch'
                using errcode = '22023', detail = 'payment_total_mismatch';
        end if;

        if v_payment_currency_count > 1 then
            raise exception 'payment_currency_mismatch'
                using errcode = '22023', detail = 'payment_currency_mismatch';
        end if;

        if exists (
            select 1 from public.transaction_item ti
            join public.transaction_item_refund_link link
              on link.ledger_id = ti.ledger_id
             and (link.refund_income_item_id = ti.id or link.refunded_item_id = ti.id)
            join public.transaction_item income on income.id = link.refund_income_item_id and income.ledger_id = link.ledger_id
            join public.transaction_record income_record on income_record.id = income.transaction_record_id
              and income_record.ledger_id = income.ledger_id and income_record.status = 'active'
            join public.transaction_item expense on expense.id = link.refunded_item_id and expense.ledger_id = link.ledger_id
            where ti.transaction_record_id = v_record.id and ti.ledger_id = v_record.ledger_id
              and public.exchange_rate_on(
                  public.transaction_record_currency(income.ledger_id, income.transaction_record_id),
                  public.transaction_record_currency(expense.ledger_id, expense.transaction_record_id),
                  public.transaction_record_local_date(income_record.transaction_at)
              ) is null
        ) then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;

        if exists (
            select 1 from public.transaction_item ti
            join public.transaction_item_reimbursement_link link
              on link.ledger_id = ti.ledger_id
             and (link.reimbursement_income_item_id = ti.id or link.target_expense_item_id = ti.id)
            join public.transaction_item income on income.id = link.reimbursement_income_item_id and income.ledger_id = link.ledger_id
            join public.transaction_record income_record on income_record.id = income.transaction_record_id
              and income_record.ledger_id = income.ledger_id and income_record.status = 'active'
            join public.transaction_item expense on expense.id = link.target_expense_item_id and expense.ledger_id = link.ledger_id
            where ti.transaction_record_id = v_record.id and ti.ledger_id = v_record.ledger_id
              and public.exchange_rate_on(
                  public.transaction_record_currency(income.ledger_id, income.transaction_record_id),
                  public.transaction_record_currency(expense.ledger_id, expense.transaction_record_id),
                  public.transaction_record_local_date(income_record.transaction_at)
              ) is null
        ) then
            raise exception 'link_exchange_rate_missing' using errcode = '22023', detail = 'link_exchange_rate_missing';
        end if;
    end loop;

    return null;
end;
$$;


ALTER FUNCTION "public"."validate_transaction_record_payments"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."void_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_income_item_id uuid;
begin
    if v_user_id is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    perform 1
    from public.ledger ledger_row
    where ledger_row.id = p_ledger_id
    for update;

    -- 与关联编辑入口一致，先锁当前交易及关联两端的交易记录，且固定按 id 排序。
    perform 1
    from public.transaction_record record_row
    where record_row.ledger_id = p_ledger_id
      and record_row.id in (
          select p_transaction_record_id
          union
          select target_item.transaction_record_id
          from public.transaction_item income_item
          join public.transaction_item_reimbursement_link reimbursement_link
            on reimbursement_link.ledger_id = income_item.ledger_id
           and reimbursement_link.reimbursement_income_item_id = income_item.id
          join public.transaction_item target_item
            on target_item.ledger_id = reimbursement_link.ledger_id
           and target_item.id = reimbursement_link.target_expense_item_id
          where income_item.ledger_id = p_ledger_id
            and income_item.transaction_record_id = p_transaction_record_id
          union
          select refunded_item.transaction_record_id
          from public.transaction_item income_item
          join public.transaction_item_refund_link refund_link
            on refund_link.ledger_id = income_item.ledger_id
           and refund_link.refund_income_item_id = income_item.id
          join public.transaction_item refunded_item
            on refunded_item.ledger_id = refund_link.ledger_id
           and refunded_item.id = refund_link.refunded_item_id
          where income_item.ledger_id = p_ledger_id
            and income_item.transaction_record_id = p_transaction_record_id
          union
          select reimbursement_income.transaction_record_id
          from public.transaction_item target_item
          join public.transaction_item_reimbursement_link reimbursement_link
            on reimbursement_link.ledger_id = target_item.ledger_id
           and reimbursement_link.target_expense_item_id = target_item.id
          join public.transaction_item reimbursement_income
            on reimbursement_income.ledger_id = reimbursement_link.ledger_id
           and reimbursement_income.id =
               reimbursement_link.reimbursement_income_item_id
          where target_item.ledger_id = p_ledger_id
            and target_item.transaction_record_id = p_transaction_record_id
          union
          select refund_income.transaction_record_id
          from public.transaction_item target_item
          join public.transaction_item_refund_link refund_link
            on refund_link.ledger_id = target_item.ledger_id
           and refund_link.refunded_item_id = target_item.id
          join public.transaction_item refund_income
            on refund_income.ledger_id = refund_link.ledger_id
           and refund_income.id = refund_link.refund_income_item_id
          where target_item.ledger_id = p_ledger_id
            and target_item.transaction_record_id = p_transaction_record_id
      )
    order by record_row.id
    for update;

    if not exists (
        select 1
        from public.transaction_record record_row
        where record_row.id = p_transaction_record_id
          and record_row.ledger_id = p_ledger_id
          and record_row.status = 'active'
          and record_row.type in ('normal', 'transfer', 'balance_adjustment')
    ) then
        raise exception 'transaction_not_found'
            using errcode = '22023', detail = 'transaction_not_found';
    end if;

    -- 母项删除仍保持原有拒绝口径，不能先清掉指向它的子项关联。
    if exists (
        select 1
        from public.transaction_item target_item
        where target_item.ledger_id = p_ledger_id
          and target_item.transaction_record_id = p_transaction_record_id
          and (
              exists (
                  select 1
                  from public.transaction_item_reimbursement_link reimbursement_link
                  where reimbursement_link.ledger_id = target_item.ledger_id
                    and reimbursement_link.target_expense_item_id = target_item.id
              )
              or exists (
                  select 1
                  from public.transaction_item_refund_link refund_link
                  where refund_link.ledger_id = target_item.ledger_id
                    and refund_link.refunded_item_id = target_item.id
              )
          )
    ) then
        raise exception 'linked_transaction_edit_forbidden'
            using errcode = 'P0001', detail = 'linked_transaction_edit_forbidden';
    end if;

    for v_income_item_id in
        select income_item_id
        from (
            select reimbursement_link.reimbursement_income_item_id as income_item_id
            from public.transaction_item income_item
            join public.transaction_item_reimbursement_link reimbursement_link
              on reimbursement_link.ledger_id = income_item.ledger_id
             and reimbursement_link.reimbursement_income_item_id = income_item.id
            where income_item.ledger_id = p_ledger_id
              and income_item.transaction_record_id = p_transaction_record_id
            union
            select refund_link.refund_income_item_id
            from public.transaction_item income_item
            join public.transaction_item_refund_link refund_link
              on refund_link.ledger_id = income_item.ledger_id
             and refund_link.refund_income_item_id = income_item.id
            where income_item.ledger_id = p_ledger_id
              and income_item.transaction_record_id = p_transaction_record_id
        ) linked_income_items
        order by income_item_id
    loop
        perform public.clear_transaction_item_income_links(
            p_ledger_id,
            v_income_item_id,
            v_user_id
        );
    end loop;

    return public.void_transaction_locked_impl(
        p_ledger_id,
        p_transaction_record_id
    );
end;
$$;


ALTER FUNCTION "public"."void_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."void_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_user_id uuid := auth.uid();
    v_record public.transaction_record;
    v_item public.transaction_item;
    v_item_count integer := 0;
    v_account_id uuid;
    v_account_delta numeric(14,2);
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    select *
    into v_record
    from public.transaction_record tr
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active'
      and tr.type in ('normal', 'transfer', 'balance_adjustment')
    for update;

    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    perform 1
    from public.account a
    where a.ledger_id = p_ledger_id
      and a.id in (
          -- 普通记录的账户来自付款明细，转账 / 余额调整来自明细。
          select m.account_id
          from public.transaction_account_movement m
          where m.transaction_record_id = p_transaction_record_id
            and m.ledger_id = p_ledger_id
      )
    order by a.id
    for no key update;

    if v_record.type = 'balance_adjustment' and exists (
        select 1 from public.transaction_item ti join public.account a on a.id=ti.account_id and a.ledger_id=ti.ledger_id
        where ti.ledger_id=p_ledger_id and ti.transaction_record_id=p_transaction_record_id and a.is_archived
    ) then
        raise exception 'balance_adjustment_account_archived' using errcode='22023', detail='balance_adjustment_account_archived';
    end if;

    if v_record.type = 'transfer' then
        perform 1
        from public.transaction_item ti
        where ti.transaction_record_id = p_transaction_record_id
          and ti.ledger_id = p_ledger_id
        order by ti.account_id, ti.id
        for update;

        if not public.transfer_items_consistent(p_ledger_id, p_transaction_record_id) then
            raise exception 'transfer_items_invalid' using errcode = '22023';
        end if;
    end if;

    v_item_count := 0;

    for v_item in
        select *
        from public.transaction_item ti
        where ti.transaction_record_id = p_transaction_record_id
          and ti.ledger_id = p_ledger_id
        order by ti.sort_order, ti.id
        for update
    loop
        v_item_count := v_item_count + 1;
    end loop;

    if v_item_count = 0 then
        raise exception 'transaction_item_invalid' using errcode = '22023';
    end if;

    -- 按账户回滚余额；普通记录的付款明细与明细一样保留供追溯。
    -- 余额为 0 的账户也调用一次，保持「含已归档账户的记录不可删除」。
    for v_account_id, v_account_delta in
        select m.account_id, sum(m.balance_delta)
        from public.transaction_account_movement m
        where m.transaction_record_id = p_transaction_record_id
          and m.ledger_id = p_ledger_id
        group by m.account_id
        order by m.account_id
    loop
        perform public.apply_account_balance_delta(
            p_ledger_id,
            v_account_id,
            -v_account_delta,
            v_user_id
        );
    end loop;

    update public.transaction_record tr
    set
        status = 'deleted',
        deleted_by = v_user_id,
        deleted_at = now(),
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'active';

    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    return p_transaction_record_id;
end;
$$;


ALTER FUNCTION "public"."void_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."void_transactions"("p_ledger_id" "uuid", "p_transaction_record_ids" "uuid"[]) RETURNS TABLE("record_id" "uuid", "outcome" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_record_id uuid;
    v_detail text;
    v_message text;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;

    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden'
            using errcode = '42501', detail = 'ledger_forbidden';
    end if;

    if coalesce(cardinality(p_transaction_record_ids), 0) not between 1 and 500 then
        raise exception 'transaction_batch_size_invalid'
            using errcode = '22023', detail = 'transaction_batch_size_invalid';
    end if;

    for v_record_id in
        select requested.id
        from (
            select distinct requested_id as id
            from unnest(p_transaction_record_ids) requested_id
            where requested_id is not null
        ) requested
        order by
            case when exists (
                select 1
                from public.transaction_item income_item
                where income_item.ledger_id = p_ledger_id
                  and income_item.transaction_record_id = requested.id
                  and (
                      exists (
                          select 1
                          from public.transaction_item_refund_link refund_link
                          where refund_link.ledger_id = income_item.ledger_id
                            and refund_link.refund_income_item_id = income_item.id
                      )
                      or exists (
                          select 1
                          from public.transaction_item_reimbursement_link reimbursement_link
                          where reimbursement_link.ledger_id = income_item.ledger_id
                            and reimbursement_link.reimbursement_income_item_id = income_item.id
                      )
                  )
            ) then 0 else 1 end,
            requested.id
    loop
        record_id := v_record_id;
        begin
            perform public.void_transaction(p_ledger_id, v_record_id);
            outcome := 'deleted';
        exception
            when sqlstate 'P0001' or sqlstate '22023' then
                get stacked diagnostics
                    v_detail = pg_exception_detail,
                    v_message = message_text;
                outcome := case coalesce(nullif(v_detail, ''), v_message)
                    when 'linked_transaction_edit_forbidden' then 'linked'
                    when 'balance_adjustment_account_archived' then 'account_archived'
                    when 'transaction_not_found' then 'not_found'
                end;
                if outcome is null then
                    raise;
                end if;
        end;
        return next;
    end loop;
end;
$$;


ALTER FUNCTION "public"."void_transactions"("p_ledger_id" "uuid", "p_transaction_record_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."warm_api_connections"() RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
declare
    v_url text;
    v_key text;
begin
    select s.decrypted_secret into v_url
    from vault.decrypted_secrets s
    where s.name = 'keep_warm_api_url';
    select s.decrypted_secret into v_key
    from vault.decrypted_secrets s
    where s.name = 'keep_warm_api_key';

    if v_url is null or v_key is null then
        return;
    end if;

    -- 6 条并发：一次页面读取通常同时发出多条查询，只保温 1 条连接不够。
    for i in 1..6 loop
        perform net.http_post(
            url := v_url || '/rest/v1/rpc/keep_api_connection_warm',
            headers := jsonb_build_object('apikey', v_key, 'Content-Type', 'application/json'),
            body := '{}'::jsonb,
            timeout_milliseconds := 5000
        );
    end loop;
end;
$$;


ALTER FUNCTION "public"."warm_api_connections"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."website_icon_object_key"("p_website_url" "text") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE PARALLEL SAFE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $_$
    select lower(url_match[2])
        || case
               when url_match[3] is null then ''
               when lower(url_match[1]) = 'https' and url_match[3]::integer = 443 then ''
               when lower(url_match[1]) = 'http' and url_match[3]::integer = 80 then ''
               else '_' || url_match[3]::integer::text
           end
    from regexp_match(
        btrim(p_website_url),
        '^(https?)://([A-Za-z0-9.-]+)(?::([0-9]{1,5}))?(?:[/?#]|$)',
        'i'
    ) url_match;
$_$;


ALTER FUNCTION "public"."website_icon_object_key"("p_website_url" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."account_holder" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "account_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "role" "text" DEFAULT 'owner'::"text" NOT NULL,
    "share_ratio" numeric(5,2),
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "placeholder_id" "uuid",
    CONSTRAINT "account_holder_identity_check" CHECK ((("user_id" IS NOT NULL) <> ("placeholder_id" IS NOT NULL))),
    CONSTRAINT "account_holder_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'co_owner'::"text"]))),
    CONSTRAINT "account_holder_share_ratio_check" CHECK ((("share_ratio" IS NULL) OR (("share_ratio" > (0)::numeric) AND ("share_ratio" <= (100)::numeric))))
);


ALTER TABLE "public"."account_holder" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."account_ledger_rate" WITH ("security_invoker"='true') AS
 SELECT "a"."ledger_id",
    "a"."id" AS "account_id",
    "a"."currency",
    "public"."exchange_rate_on"("a"."currency", "l"."base_currency", (("now"() AT TIME ZONE 'UTC'::"text"))::"date") AS "ledger_rate"
   FROM ("public"."account" "a"
     JOIN "public"."ledger" "l" ON (("l"."id" = "a"."ledger_id")));


ALTER VIEW "public"."account_ledger_rate" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."account_name_scope" (
    "account_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "type" "text" NOT NULL,
    "currency" "text" NOT NULL,
    "holder_user_id" "uuid",
    "holder_placeholder_id" "uuid",
    CONSTRAINT "account_name_scope_identity_check" CHECK ((("holder_user_id" IS NULL) OR ("holder_placeholder_id" IS NULL)))
);


ALTER TABLE "public"."account_name_scope" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."api_token" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "token_hash" "text" NOT NULL,
    "token_prefix" "text" NOT NULL,
    "can_write" boolean DEFAULT false NOT NULL,
    "expires_at" timestamp with time zone,
    "last_used_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "api_token_name_check" CHECK ((("char_length"("btrim"("name")) >= 1) AND ("char_length"("btrim"("name")) <= 50))),
    CONSTRAINT "api_token_token_hash_check" CHECK (("token_hash" ~ '^[0-9a-f]{64}$'::"text")),
    CONSTRAINT "api_token_token_prefix_check" CHECK ((("char_length"("token_prefix") >= 4) AND ("char_length"("token_prefix") <= 16)))
);


ALTER TABLE "public"."api_token" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."app_user" (
    "id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "email" "text",
    "avatar_url" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "current_ledger_id" "uuid",
    "transaction_color_scheme" "text" DEFAULT 'expense_green_income_red'::"text" NOT NULL,
    "theme_key" "text" DEFAULT 'amberWarmth'::"text" NOT NULL,
    "merchant_picker_columns" smallint DEFAULT 4 NOT NULL,
    "category_picker_columns" smallint DEFAULT 4 NOT NULL,
    "home_greeting_enabled" boolean DEFAULT true NOT NULL,
    "home_greeting_holiday_countries" "text"[] DEFAULT ARRAY['CN'::"text"] NOT NULL,
    "account_picker_columns" smallint DEFAULT 4 NOT NULL,
    "frequent_merchant_count" smallint DEFAULT 8 NOT NULL,
    "recommended_account_count" smallint DEFAULT 3 NOT NULL,
    "locale" "text",
    CONSTRAINT "app_user_account_picker_columns_check" CHECK ((("account_picker_columns" >= 3) AND ("account_picker_columns" <= 6))),
    CONSTRAINT "app_user_avatar_url_check" CHECK ((("avatar_url" IS NULL) OR ("avatar_url" ~ '^https://'::"text"))),
    CONSTRAINT "app_user_category_picker_columns_check" CHECK ((("category_picker_columns" >= 3) AND ("category_picker_columns" <= 6))),
    CONSTRAINT "app_user_display_name_check" CHECK ((("length"(TRIM(BOTH FROM "display_name")) >= 1) AND ("length"(TRIM(BOTH FROM "display_name")) <= 100))),
    CONSTRAINT "app_user_email_length_check" CHECK ((("email" IS NULL) OR ("length"("email") <= 255))),
    CONSTRAINT "app_user_frequent_merchant_count_check" CHECK ((("frequent_merchant_count" >= 3) AND ("frequent_merchant_count" <= 24))),
    CONSTRAINT "app_user_home_greeting_holiday_countries_check" CHECK ((("home_greeting_holiday_countries" <@ ARRAY['CN'::"text", 'JP'::"text", 'US'::"text"]) AND ("cardinality"("home_greeting_holiday_countries") <= 3))),
    CONSTRAINT "app_user_locale_check" CHECK ((("locale" IS NULL) OR ("locale" = ANY (ARRAY['zh-CN'::"text", 'ja'::"text", 'en'::"text"])))),
    CONSTRAINT "app_user_merchant_picker_columns_check" CHECK ((("merchant_picker_columns" >= 3) AND ("merchant_picker_columns" <= 6))),
    CONSTRAINT "app_user_recommended_account_count_check" CHECK ((("recommended_account_count" >= 3) AND ("recommended_account_count" <= 24))),
    CONSTRAINT "app_user_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'disabled'::"text"]))),
    CONSTRAINT "app_user_theme_key_check" CHECK (("theme_key" = ANY (ARRAY['amberWarmth'::"text", 'lavenderDream'::"text", 'emeraldMorning'::"text", 'sakuraStory'::"text", 'deepSeaStarlight'::"text", 'flameRed'::"text"]))),
    CONSTRAINT "app_user_transaction_color_scheme_check" CHECK (("transaction_color_scheme" = ANY (ARRAY['expense_red_income_green'::"text", 'expense_green_income_red'::"text"])))
);


ALTER TABLE "public"."app_user" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."auth_otp_attempt" (
    "id" bigint NOT NULL,
    "purpose" "text" NOT NULL,
    "attempt_type" "text" NOT NULL,
    "email_hash" "text" NOT NULL,
    "ip_hash" "text" NOT NULL,
    "result" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "auth_otp_attempt_attempt_type_check" CHECK (("attempt_type" = ANY (ARRAY['send'::"text", 'verify_failure'::"text", 'availability_check'::"text"]))),
    CONSTRAINT "auth_otp_attempt_email_hash_check" CHECK (("length"("email_hash") = 64)),
    CONSTRAINT "auth_otp_attempt_ip_hash_check" CHECK (("length"("ip_hash") = 64)),
    CONSTRAINT "auth_otp_attempt_purpose_check" CHECK (("purpose" = 'signup'::"text")),
    CONSTRAINT "auth_otp_attempt_result_check" CHECK (("result" = ANY (ARRAY['success'::"text", 'blocked'::"text", 'failed'::"text"])))
);


ALTER TABLE "public"."auth_otp_attempt" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."auth_otp_attempt_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."auth_otp_attempt_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."auth_otp_attempt_id_seq" OWNED BY "public"."auth_otp_attempt"."id";



CREATE TABLE IF NOT EXISTS "public"."budget" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "category_id" "uuid" NOT NULL,
    "budget_month" "date" NOT NULL,
    "scope" "text" DEFAULT 'category_only'::"text" NOT NULL,
    "amount" numeric(14,2) NOT NULL,
    "note" "text",
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "budget_amount_check" CHECK (("amount" > (0)::numeric)),
    CONSTRAINT "budget_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "budget_month_check" CHECK ((EXTRACT(day FROM "budget_month") = (1)::numeric)),
    CONSTRAINT "budget_note_check" CHECK ((("note" IS NULL) OR ("length"("note") <= 1000))),
    CONSTRAINT "budget_scope_check" CHECK (("scope" = ANY (ARRAY['category_only'::"text", 'category_with_children'::"text"])))
);


ALTER TABLE "public"."budget" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."category" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "parent_id" "uuid",
    "type" "text" NOT NULL,
    "name" "text" NOT NULL,
    "icon_name" "text" DEFAULT 'default'::"text" NOT NULL,
    "color" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "system_key" "text",
    CONSTRAINT "category_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "category_color_check" CHECK ((("color" IS NULL) OR ("color" ~ '^#[0-9A-Fa-f]{6}$'::"text"))),
    CONSTRAINT "category_icon_name_check" CHECK ((("icon_name" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text") AND ("length"("icon_name") <= 100))),
    CONSTRAINT "category_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "category_parent_not_self_check" CHECK ((("parent_id" IS NULL) OR ("parent_id" <> "id"))),
    CONSTRAINT "category_system_key_check" CHECK (("system_key" = ANY (ARRAY['special_income'::"text", 'refund'::"text", 'reimbursement'::"text", 'system_expense'::"text", 'transfer_fee'::"text", 'consumption_tax'::"text", 'discount'::"text"]))),
    CONSTRAINT "category_type_check" CHECK (("type" = ANY (ARRAY['expense'::"text", 'income'::"text"])))
);


ALTER TABLE "public"."category" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."client_request" (
    "request_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "transaction_record_id" "uuid" NOT NULL,
    "transaction_id" bigint DEFAULT "txid_current"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."client_request" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."exchange_rate" (
    "rate_date" "date" NOT NULL,
    "currency" "text" NOT NULL,
    "rate_per_eur" numeric(18,8) NOT NULL,
    "source" "text" DEFAULT 'ecb'::"text" NOT NULL,
    "fetched_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "exchange_rate_currency_check" CHECK ((("currency" ~ '^[A-Z]{3}$'::"text") AND ("currency" <> 'EUR'::"text"))),
    CONSTRAINT "exchange_rate_rate_per_eur_check" CHECK (("rate_per_eur" > (0)::numeric))
);


ALTER TABLE "public"."exchange_rate" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."import_job_unit" (
    "job_id" "uuid" NOT NULL,
    "seq" integer NOT NULL,
    "unit" "jsonb" NOT NULL,
    "photos" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "photo_failed" boolean DEFAULT false NOT NULL,
    "row_origins" "jsonb",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "reason" "text",
    "warning" "text",
    "transaction_record_id" "uuid",
    "attempts" integer DEFAULT 0 NOT NULL,
    "retryable" boolean DEFAULT false NOT NULL,
    CONSTRAINT "import_job_unit_attempts_check" CHECK (("attempts" >= 0)),
    CONSTRAINT "import_job_unit_reason_check" CHECK ((("reason" IS NULL) OR ("length"("reason") <= 1000))),
    CONSTRAINT "import_job_unit_seq_check" CHECK (("seq" >= 0)),
    CONSTRAINT "import_job_unit_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'succeeded'::"text", 'failed'::"text"]))),
    CONSTRAINT "import_job_unit_warning_check" CHECK ((("warning" IS NULL) OR ("length"("warning") <= 1000)))
);


ALTER TABLE "public"."import_job_unit" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_deletion_context" (
    "transaction_id" "xid8" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL
);


ALTER TABLE "public"."ledger_deletion_context" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_entity_activity_state" (
    "target_type" "text" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "snapshot" "jsonb" NOT NULL,
    "tx_id" "xid8" NOT NULL,
    CONSTRAINT "ledger_entity_activity_state_target_type_check" CHECK (("target_type" = ANY (ARRAY['merchant'::"text", 'category'::"text", 'account'::"text", 'merchant_tag'::"text", 'ledger'::"text", 'member'::"text", 'invite'::"text", 'recurring'::"text"])))
);


ALTER TABLE "public"."ledger_entity_activity_state" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_invite" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "inviter_user_id" "uuid" NOT NULL,
    "token_hash" "text" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "accepted_at" timestamp with time zone,
    "accepted_by" "uuid",
    "revoked_at" timestamp with time zone,
    "revoked_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by" "uuid" NOT NULL,
    "invite_token" "text",
    "placeholder_id" "uuid",
    CONSTRAINT "ledger_invite_acceptance_check" CHECK (((("accepted_at" IS NULL) AND ("accepted_by" IS NULL)) OR (("accepted_at" IS NOT NULL) AND ("accepted_by" IS NOT NULL)))),
    CONSTRAINT "ledger_invite_pending_requires_placeholder" CHECK ((("placeholder_id" IS NOT NULL) OR ("accepted_at" IS NOT NULL) OR ("revoked_at" IS NOT NULL))),
    CONSTRAINT "ledger_invite_revocation_check" CHECK (((("revoked_at" IS NULL) AND ("revoked_by" IS NULL)) OR (("revoked_at" IS NOT NULL) AND ("revoked_by" IS NOT NULL)))),
    CONSTRAINT "ledger_invite_role_check" CHECK (("role" = ANY (ARRAY['admin'::"text", 'member'::"text", 'viewer'::"text"]))),
    CONSTRAINT "ledger_invite_token_length_check" CHECK ((("invite_token" IS NULL) OR ("length"("invite_token") = 64))),
    CONSTRAINT "ledger_invite_token_lifecycle_check" CHECK (((("accepted_at" IS NULL) AND ("revoked_at" IS NULL) AND ("invite_token" IS NOT NULL)) OR ((("accepted_at" IS NOT NULL) OR ("revoked_at" IS NOT NULL)) AND ("invite_token" IS NULL))))
);


ALTER TABLE "public"."ledger_invite" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ledger_member_display_setting" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "display_color" "text" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "display_name" "text",
    CONSTRAINT "ledger_member_display_setting_color_check" CHECK (("display_color" = ANY (ARRAY['jade'::"text", 'aqua'::"text", 'sky'::"text", 'indigo'::"text", 'lavender'::"text", 'magenta'::"text", 'sakura'::"text", 'rose'::"text", 'amber'::"text", 'lime'::"text"]))),
    CONSTRAINT "ledger_member_display_setting_display_name_check" CHECK ((("display_name" IS NULL) OR (("btrim"("display_name") <> ''::"text") AND ("length"("btrim"("display_name")) <= 100))))
);


ALTER TABLE "public"."ledger_member_display_setting" OWNER TO "postgres";


COMMENT ON COLUMN "public"."ledger_member_display_setting"."display_name" IS '当前账本内使用的成员昵称。为空时回退到 app_user.display_name。';



CREATE TABLE IF NOT EXISTS "public"."ledger_placeholder_member" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "claimed_by" "uuid",
    "claimed_at" timestamp with time zone,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ledger_placeholder_member_claim_check" CHECK ((("claimed_by" IS NULL) = ("claimed_at" IS NULL))),
    CONSTRAINT "ledger_placeholder_member_name_check" CHECK ((("display_name" <> ''::"text") AND ("display_name" = "btrim"("display_name"))))
);


ALTER TABLE "public"."ledger_placeholder_member" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."merchant" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "website_url" "text",
    "icon_url" "text",
    "icon_fetch_status" "text" DEFAULT 'none'::"text" NOT NULL,
    "icon_fetched_at" timestamp with time zone,
    "icon_fetch_error" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "note" "text",
    CONSTRAINT "merchant_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "merchant_icon_fetch_error_check" CHECK ((("icon_fetch_error" IS NULL) OR ("length"("icon_fetch_error") <= 1000))),
    CONSTRAINT "merchant_icon_fetch_status_check" CHECK (("icon_fetch_status" = ANY (ARRAY['none'::"text", 'pending'::"text", 'success'::"text", 'failed'::"text"]))),
    CONSTRAINT "merchant_icon_url_check" CHECK ((("icon_url" IS NULL) OR ("icon_url" ~ '^https://'::"text") OR ("icon_url" ~ '^kura:[a-z0-9-]+$'::"text"))),
    CONSTRAINT "merchant_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "merchant_note_check" CHECK ((("note" IS NULL) OR ("length"("note") <= 1000))),
    CONSTRAINT "merchant_website_url_check" CHECK ((("website_url" IS NULL) OR ("website_url" ~ '^https?://'::"text")))
);


ALTER TABLE "public"."merchant" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."merchant_alias" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "merchant_id" "uuid" NOT NULL,
    "alias" "text" NOT NULL,
    "locale" "text",
    "note" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_by" "uuid",
    "archived_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_preferred" boolean DEFAULT false NOT NULL,
    CONSTRAINT "merchant_alias_alias_check" CHECK ((("length"(TRIM(BOTH FROM "alias")) >= 1) AND ("length"(TRIM(BOTH FROM "alias")) <= 100))),
    CONSTRAINT "merchant_alias_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL)))),
    CONSTRAINT "merchant_alias_locale_check" CHECK ((("locale" IS NULL) OR (("length"(TRIM(BOTH FROM "locale")) >= 2) AND ("length"(TRIM(BOTH FROM "locale")) <= 20)))),
    CONSTRAINT "merchant_alias_note_check" CHECK ((("note" IS NULL) OR ("length"("note") <= 1000))),
    CONSTRAINT "merchant_alias_preferred_active_check" CHECK (((NOT "is_preferred") OR (NOT "is_archived")))
);


ALTER TABLE "public"."merchant_alias" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."merchant_tag_links" (
    "merchant_id" "uuid" NOT NULL,
    "tag_id" "uuid" NOT NULL
);


ALTER TABLE "public"."merchant_tag_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."merchant_tags" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "icon" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_at" timestamp with time zone,
    "archived_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by" "uuid",
    CONSTRAINT "merchant_tags_archive_check" CHECK (((("is_archived" = false) AND ("archived_at" IS NULL) AND ("archived_by" IS NULL)) OR (("is_archived" = true) AND ("archived_at" IS NOT NULL) AND ("archived_by" IS NOT NULL)))),
    CONSTRAINT "merchant_tags_icon_check" CHECK ((("icon" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text") AND ("length"("icon") <= 32))),
    CONSTRAINT "merchant_tags_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100)))
);


ALTER TABLE "public"."merchant_tags" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."recurring_entry" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "frequency" "text" NOT NULL,
    "day_rule" "text" DEFAULT 'fixed'::"text" NOT NULL,
    "day_of_month" smallint,
    "month" smallint,
    "weekday" smallint,
    "holiday_shift" "text" DEFAULT 'next'::"text" NOT NULL,
    "holiday_country" "text" NOT NULL,
    "due_action" "text" NOT NULL,
    "start_date" "date" NOT NULL,
    "end_date" "date",
    "generate_from" "date" NOT NULL,
    "template" "jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "name" "text",
    "enabled" boolean DEFAULT true NOT NULL,
    "auto_time" time without time zone DEFAULT '12:00:00'::time without time zone NOT NULL,
    CONSTRAINT "recurring_entry_check" CHECK ((("end_date" IS NULL) OR ("end_date" >= "start_date"))),
    CONSTRAINT "recurring_entry_check1" CHECK (((("frequency" = 'monthly'::"text") AND (("day_rule" <> 'fixed'::"text") OR ("day_of_month" IS NOT NULL))) OR (("frequency" = 'weekly'::"text") AND ("day_rule" = 'fixed'::"text") AND ("weekday" IS NOT NULL)) OR (("frequency" = 'yearly'::"text") AND ("day_rule" = 'fixed'::"text") AND ("month" IS NOT NULL) AND ("day_of_month" IS NOT NULL)))),
    CONSTRAINT "recurring_entry_day_of_month_check" CHECK ((("day_of_month" >= 1) AND ("day_of_month" <= 31))),
    CONSTRAINT "recurring_entry_day_rule_check" CHECK (("day_rule" = ANY (ARRAY['fixed'::"text", 'first_workday'::"text", 'last_workday'::"text"]))),
    CONSTRAINT "recurring_entry_due_action_check" CHECK (("due_action" = ANY (ARRAY['auto'::"text", 'remind'::"text"]))),
    CONSTRAINT "recurring_entry_frequency_check" CHECK (("frequency" = ANY (ARRAY['monthly'::"text", 'weekly'::"text", 'yearly'::"text"]))),
    CONSTRAINT "recurring_entry_holiday_country_check" CHECK (("holiday_country" = ANY (ARRAY['jp'::"text", 'cn'::"text"]))),
    CONSTRAINT "recurring_entry_holiday_shift_check" CHECK (("holiday_shift" = ANY (ARRAY['next'::"text", 'previous'::"text", 'none'::"text"]))),
    CONSTRAINT "recurring_entry_month_check" CHECK ((("month" >= 1) AND ("month" <= 12))),
    CONSTRAINT "recurring_entry_name_check" CHECK ((("name" IS NULL) OR (("char_length"("name") >= 1) AND ("char_length"("name") <= 50)))),
    CONSTRAINT "recurring_entry_template_check" CHECK ((("jsonb_typeof"("template") = 'object'::"text") AND (("template" ->> 'type'::"text") = ANY (ARRAY['expense'::"text", 'income'::"text", 'transfer'::"text"])))),
    CONSTRAINT "recurring_entry_weekday_check" CHECK ((("weekday" >= 0) AND ("weekday" <= 6)))
);


ALTER TABLE "public"."recurring_entry" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."recurring_entry_occurrence" (
    "recurring_entry_id" "uuid" NOT NULL,
    "due_date" "date" NOT NULL,
    "status" "text" NOT NULL,
    "transaction_record_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "auto" boolean DEFAULT false NOT NULL,
    CONSTRAINT "recurring_entry_occurrence_status_check" CHECK (("status" = ANY (ARRAY['recorded'::"text", 'skipped'::"text"])))
);


ALTER TABLE "public"."recurring_entry_occurrence" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."temporary_memo" (
    "user_id" "uuid" NOT NULL,
    "content" "text" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "temporary_memo_content_check" CHECK (("length"("content") <= 1000))
);


ALTER TABLE "public"."temporary_memo" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."temporary_memo_file" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "file_name" "text" NOT NULL,
    "content_type" "text" NOT NULL,
    "byte_size" bigint NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "storage_path" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "temporary_memo_file_byte_size_check" CHECK ((("byte_size" >= 1) AND ("byte_size" <= 52428800))),
    CONSTRAINT "temporary_memo_file_content_type_check" CHECK (("content_type" = ANY (ARRAY['application/zip'::"text", 'application/x-zip-compressed'::"text", 'image/jpeg'::"text", 'image/png'::"text", 'image/gif'::"text", 'image/webp'::"text", 'image/heic'::"text", 'image/heif'::"text"]))),
    CONSTRAINT "temporary_memo_file_file_name_check" CHECK ((("length"("file_name") >= 1) AND ("length"("file_name") <= 255))),
    CONSTRAINT "temporary_memo_file_path_matches_id" CHECK (("storage_path" = ((("user_id")::"text" || '/'::"text") || ("id")::"text"))),
    CONSTRAINT "temporary_memo_file_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'uploaded'::"text"])))
);


ALTER TABLE "public"."temporary_memo_file" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_item" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "transaction_record_id" "uuid" NOT NULL,
    "account_id" "uuid",
    "category_id" "uuid",
    "amount" numeric(14,2) DEFAULT 0 NOT NULL,
    "discount_amount" numeric(14,2) DEFAULT 0 NOT NULL,
    "balance_delta" numeric(14,2),
    "note" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "special_status" "public"."transaction_item_special_status",
    "manually_settled" boolean DEFAULT false NOT NULL,
    CONSTRAINT "transaction_item_discount_amount_check" CHECK (("discount_amount" >= (0)::numeric)),
    CONSTRAINT "transaction_item_note_check" CHECK ((("note" IS NULL) OR ("length"("note") <= 1000)))
);


ALTER TABLE "public"."transaction_item" OWNER TO "postgres";


COMMENT ON COLUMN "public"."transaction_item"."manually_settled" IS '原支出明细的手动结清标记；仅在存在正向退款 / 报销抵消时生效。';



CREATE TABLE IF NOT EXISTS "public"."transaction_payment" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "transaction_record_id" "uuid" NOT NULL,
    "account_id" "uuid" NOT NULL,
    "amount" numeric(14,2) NOT NULL,
    "balance_delta" numeric(14,2) NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "transaction_payment_amount_check" CHECK (("amount" >= (0)::numeric)),
    CONSTRAINT "transaction_payment_delta_matches_amount_check" CHECK (("abs"("balance_delta") = "amount")),
    CONSTRAINT "transaction_payment_sort_order_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "public"."transaction_payment" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_record" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "transaction_at" timestamp with time zone NOT NULL,
    "merchant_id" "uuid",
    "title" "text",
    "note" "text",
    "discount_amount" numeric(14,2) DEFAULT 0 NOT NULL,
    "discount_allocation_method" "text" DEFAULT 'none'::"text" NOT NULL,
    "deleted_by" "uuid",
    "deleted_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_via_api_token" boolean DEFAULT false NOT NULL,
    "updated_via_api_token" boolean DEFAULT false NOT NULL,
    CONSTRAINT "balance_adjustment_no_merchant" CHECK ((("type" <> 'balance_adjustment'::"text") OR ("merchant_id" IS NULL))),
    CONSTRAINT "transaction_record_deleted_check" CHECK (((("status" = 'active'::"text") AND ("deleted_at" IS NULL) AND ("deleted_by" IS NULL)) OR (("status" = 'deleted'::"text") AND ("deleted_at" IS NOT NULL)))),
    CONSTRAINT "transaction_record_discount_allocation_method_check" CHECK (("discount_allocation_method" = ANY (ARRAY['none'::"text", 'proportional'::"text", 'manual'::"text"]))),
    CONSTRAINT "transaction_record_discount_amount_check" CHECK (("discount_amount" >= (0)::numeric)),
    CONSTRAINT "transaction_record_note_check" CHECK ((("note" IS NULL) OR ("length"("note") <= 2000))),
    CONSTRAINT "transaction_record_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'deleted'::"text"]))),
    CONSTRAINT "transaction_record_title_check" CHECK ((("title" IS NULL) OR (("length"(TRIM(BOTH FROM "title")) >= 1) AND ("length"(TRIM(BOTH FROM "title")) <= 200)))),
    CONSTRAINT "transaction_record_type_check" CHECK (("type" = ANY (ARRAY['normal'::"text", 'transfer'::"text", 'balance_adjustment'::"text"])))
);


ALTER TABLE "public"."transaction_record" OWNER TO "postgres";


COMMENT ON COLUMN "public"."transaction_record"."created_via_api_token" IS '经 API 令牌新增的记录（用户的 AI 代记）。';



COMMENT ON COLUMN "public"."transaction_record"."updated_via_api_token" IS '最后一次由用户发起的修改经 API 令牌完成（新增也算一次）。';



CREATE OR REPLACE VIEW "public"."transaction_account_movement" WITH ("security_invoker"='true') AS
 SELECT "p"."ledger_id",
    "p"."transaction_record_id",
    "p"."account_id",
    "p"."amount",
    "p"."balance_delta",
    "p"."sort_order"
   FROM ("public"."transaction_payment" "p"
     JOIN "public"."transaction_record" "tr" ON ((("tr"."id" = "p"."transaction_record_id") AND ("tr"."ledger_id" = "p"."ledger_id"))))
  WHERE ("tr"."type" = 'normal'::"text")
UNION ALL
 SELECT "ti"."ledger_id",
    "ti"."transaction_record_id",
    "ti"."account_id",
    "ti"."amount",
    "ti"."balance_delta",
    "ti"."sort_order"
   FROM ("public"."transaction_item" "ti"
     JOIN "public"."transaction_record" "tr" ON ((("tr"."id" = "ti"."transaction_record_id") AND ("tr"."ledger_id" = "ti"."ledger_id"))))
  WHERE ("tr"."type" = ANY (ARRAY['transfer'::"text", 'balance_adjustment'::"text"]));


ALTER VIEW "public"."transaction_account_movement" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_attachment" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "transaction_record_id" "uuid",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "storage_path" "text" NOT NULL,
    "thumbnail_path" "text" NOT NULL,
    "byte_size" integer NOT NULL,
    "width" integer NOT NULL,
    "height" integer NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "attachment_claim_requires_upload" CHECK ((("transaction_record_id" IS NULL) OR ("status" = 'uploaded'::"text"))),
    CONSTRAINT "attachment_paths_match_id" CHECK ((("storage_path" = (((("ledger_id")::"text" || '/'::"text") || ("id")::"text") || '.jpg'::"text")) AND ("thumbnail_path" = (((("ledger_id")::"text" || '/'::"text") || ("id")::"text") || '_thumb.jpg'::"text")))),
    CONSTRAINT "transaction_attachment_byte_size_check" CHECK ((("byte_size" >= 1) AND ("byte_size" <= 2097152))),
    CONSTRAINT "transaction_attachment_height_check" CHECK ((("height" >= 1) AND ("height" <= 20000))),
    CONSTRAINT "transaction_attachment_sort_order_check" CHECK (("sort_order" >= 0)),
    CONSTRAINT "transaction_attachment_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'uploaded'::"text"]))),
    CONSTRAINT "transaction_attachment_width_check" CHECK ((("width" >= 1) AND ("width" <= 20000)))
);


ALTER TABLE "public"."transaction_attachment" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_attachment_storage_deletion" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "storage_path" "text" NOT NULL,
    "thumbnail_path" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."transaction_attachment_storage_deletion" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_item_refund_link" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "refunded_item_id" "uuid" NOT NULL,
    "refund_income_item_id" "uuid" NOT NULL,
    "refund_amount" numeric(14,2) NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "transaction_item_refund_link_different_items_check" CHECK (("refunded_item_id" <> "refund_income_item_id")),
    CONSTRAINT "transaction_item_refund_link_refund_amount_check" CHECK (("refund_amount" >= (0)::numeric))
);


ALTER TABLE "public"."transaction_item_refund_link" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_item_reimbursement_link" (
    "ledger_id" "uuid" NOT NULL,
    "target_expense_item_id" "uuid" NOT NULL,
    "reimbursement_income_item_id" "uuid" NOT NULL,
    "reimbursement_amount" numeric(14,2) NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "transaction_item_reimbursement_link_amount_check" CHECK (("reimbursement_amount" >= (0)::numeric)),
    CONSTRAINT "transaction_item_reimbursement_link_different_items_check" CHECK (("target_expense_item_id" <> "reimbursement_income_item_id"))
);


ALTER TABLE "public"."transaction_item_reimbursement_link" OWNER TO "postgres";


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


ALTER VIEW "public"."transaction_item_with_refund" OWNER TO "postgres";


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
    COALESCE((("target_category"."type" = 'expense'::"text") AND ("item_view"."amount" >= (0)::numeric) AND (((("item_view"."amount" - COALESCE("item_view"."refunded_amount", (0)::numeric)) - COALESCE("item_view"."reimbursement_amount", (0)::numeric)) <= (0)::numeric) OR (("target_item"."manually_settled" IS TRUE) AND ((COALESCE("item_view"."refunded_amount", (0)::numeric) + COALESCE("item_view"."reimbursement_amount", (0)::numeric)) > (0)::numeric)))), false) AS "is_settled"
   FROM (("public"."transaction_item_with_refund" "item_view"
     JOIN "public"."transaction_item" "target_item" ON ((("target_item"."id" = "item_view"."id") AND ("target_item"."ledger_id" = "item_view"."ledger_id"))))
     LEFT JOIN "public"."category" "target_category" ON ((("target_category"."id" = "target_item"."category_id") AND ("target_category"."ledger_id" = "target_item"."ledger_id"))));


ALTER VIEW "public"."transaction_item_with_refund_and_manual_settlement" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_record_activity_state" (
    "transaction_record_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "snapshot" "jsonb" NOT NULL,
    "tx_id" "xid8" NOT NULL
);


ALTER TABLE "public"."transaction_record_activity_state" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."transaction_record_import_source" (
    "transaction_record_id" "uuid" NOT NULL,
    "ledger_id" "uuid" NOT NULL,
    "source" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "transaction_record_import_source_source_check" CHECK (("source" = ANY (ARRAY['excel'::"text", 'suishouji'::"text"])))
);


ALTER TABLE "public"."transaction_record_import_source" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."transaction_record_ledger_rate" WITH ("security_invoker"='true') AS
 SELECT "tr"."ledger_id",
    "tr"."id" AS "record_id",
        CASE
            WHEN ("tr"."type" = 'normal'::"text") THEN "rc"."currency"
            WHEN ("tr"."type" = 'transfer'::"text") THEN "fee"."currency"
            ELSE NULL::"text"
        END AS "currency",
        CASE
            WHEN ("tr"."type" = 'normal'::"text") THEN "public"."exchange_rate_on"("rc"."currency", "l"."base_currency", "public"."transaction_record_local_date"("tr"."transaction_at"))
            WHEN (("tr"."type" = 'transfer'::"text") AND ("fee"."currency" IS NOT NULL)) THEN "public"."exchange_rate_on"("fee"."currency", "l"."base_currency", "public"."transaction_record_local_date"("tr"."transaction_at"))
            ELSE (1)::numeric
        END AS "ledger_rate"
   FROM ((("public"."transaction_record" "tr"
     JOIN "public"."ledger" "l" ON (("l"."id" = "tr"."ledger_id")))
     LEFT JOIN LATERAL ( SELECT "a"."currency"
           FROM ("public"."transaction_account_movement" "m"
             JOIN "public"."account" "a" ON ((("a"."id" = "m"."account_id") AND ("a"."ledger_id" = "m"."ledger_id"))))
          WHERE (("m"."ledger_id" = "tr"."ledger_id") AND ("m"."transaction_record_id" = "tr"."id") AND ("tr"."type" = 'normal'::"text"))
          ORDER BY "m"."sort_order", "m"."account_id"
         LIMIT 1) "rc" ON (true))
     LEFT JOIN LATERAL ( SELECT "a"."currency"
           FROM ("public"."transaction_item" "ti"
             JOIN "public"."account" "a" ON ((("a"."id" = "ti"."account_id") AND ("a"."ledger_id" = "ti"."ledger_id"))))
          WHERE (("tr"."type" = 'transfer'::"text") AND ("ti"."ledger_id" = "tr"."ledger_id") AND ("ti"."transaction_record_id" = "tr"."id") AND ("ti"."category_id" IS NOT NULL))
         LIMIT 1) "fee" ON (true));


ALTER VIEW "public"."transaction_record_ledger_rate" OWNER TO "postgres";


ALTER TABLE ONLY "public"."auth_otp_attempt" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."auth_otp_attempt_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."account_name_scope"
    ADD CONSTRAINT "account_active_name_unique" UNIQUE NULLS NOT DISTINCT ("ledger_id", "name", "type", "currency", "holder_user_id", "holder_placeholder_id") DEFERRABLE INITIALLY DEFERRED;



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_unique" UNIQUE ("account_id", "user_id");



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."account_name_scope"
    ADD CONSTRAINT "account_name_scope_pkey" PRIMARY KEY ("account_id");



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_token"
    ADD CONSTRAINT "api_token_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."api_token"
    ADD CONSTRAINT "api_token_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."auth_otp_attempt"
    ADD CONSTRAINT "auth_otp_attempt_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."client_request"
    ADD CONSTRAINT "client_request_pkey" PRIMARY KEY ("request_id");



ALTER TABLE ONLY "public"."exchange_rate"
    ADD CONSTRAINT "exchange_rate_pkey" PRIMARY KEY ("rate_date", "currency");



ALTER TABLE ONLY "public"."import_job"
    ADD CONSTRAINT "import_job_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."import_job_unit"
    ADD CONSTRAINT "import_job_unit_pkey" PRIMARY KEY ("job_id", "seq");



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger_activity_target"
    ADD CONSTRAINT "ledger_activity_target_pkey" PRIMARY KEY ("activity_id", "target_type", "target_id");



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_tx_id_ledger_id_key" UNIQUE ("tx_id", "ledger_id");



ALTER TABLE ONLY "public"."ledger_deletion_context"
    ADD CONSTRAINT "ledger_deletion_context_pkey" PRIMARY KEY ("transaction_id");



ALTER TABLE ONLY "public"."ledger_entity_activity_state"
    ADD CONSTRAINT "ledger_entity_activity_state_pkey" PRIMARY KEY ("target_type", "target_id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_unique" UNIQUE ("ledger_id", "user_id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger"
    ADD CONSTRAINT "ledger_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger_placeholder_member"
    ADD CONSTRAINT "ledger_placeholder_member_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ledger_placeholder_member"
    ADD CONSTRAINT "ledger_placeholder_member_same_ledger_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."merchant_alias"
    ADD CONSTRAINT "merchant_alias_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."merchant_tag_links"
    ADD CONSTRAINT "merchant_tag_links_pkey" PRIMARY KEY ("merchant_id", "tag_id");



ALTER TABLE ONLY "public"."merchant_tags"
    ADD CONSTRAINT "merchant_tags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."recurring_entry_occurrence"
    ADD CONSTRAINT "recurring_entry_occurrence_pkey" PRIMARY KEY ("recurring_entry_id", "due_date");



ALTER TABLE ONLY "public"."recurring_entry"
    ADD CONSTRAINT "recurring_entry_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."temporary_memo_file"
    ADD CONSTRAINT "temporary_memo_file_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."temporary_memo_file"
    ADD CONSTRAINT "temporary_memo_file_storage_path_key" UNIQUE ("storage_path");



ALTER TABLE ONLY "public"."temporary_memo"
    ADD CONSTRAINT "temporary_memo_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."transaction_attachment_storage_deletion"
    ADD CONSTRAINT "transaction_attachment_storage__storage_path_thumbnail_path_key" UNIQUE ("storage_path", "thumbnail_path");



ALTER TABLE ONLY "public"."transaction_attachment_storage_deletion"
    ADD CONSTRAINT "transaction_attachment_storage_deletion_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_storage_path_key" UNIQUE ("storage_path");



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_thumbnail_path_key" UNIQUE ("thumbnail_path");



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_income_unique" UNIQUE ("refund_income_item_id");



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."transaction_item_reimbursement_link"
    ADD CONSTRAINT "transaction_item_reimbursement_link_income_unique" UNIQUE ("reimbursement_income_item_id");



ALTER TABLE ONLY "public"."transaction_payment"
    ADD CONSTRAINT "transaction_payment_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."transaction_payment"
    ADD CONSTRAINT "transaction_payment_record_account_unique" UNIQUE ("transaction_record_id", "account_id");



ALTER TABLE ONLY "public"."transaction_record_activity_state"
    ADD CONSTRAINT "transaction_record_activity_state_pkey" PRIMARY KEY ("transaction_record_id");



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_id_ledger_id_unique" UNIQUE ("id", "ledger_id");



ALTER TABLE ONLY "public"."transaction_record_import_source"
    ADD CONSTRAINT "transaction_record_import_source_pkey" PRIMARY KEY ("transaction_record_id");



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_pkey" PRIMARY KEY ("id");



CREATE INDEX "account_active_idx" ON "public"."account" USING "btree" ("ledger_id", "sort_order", "id") WHERE ("is_archived" = false);



CREATE INDEX "account_holder_account_ledger_idx" ON "public"."account_holder" USING "btree" ("account_id", "ledger_id");



CREATE INDEX "account_holder_ledger_id_idx" ON "public"."account_holder" USING "btree" ("ledger_id");



CREATE INDEX "account_holder_placeholder_id_idx" ON "public"."account_holder" USING "btree" ("placeholder_id") WHERE ("placeholder_id" IS NOT NULL);



CREATE UNIQUE INDEX "account_holder_single_user_unique" ON "public"."account_holder" USING "btree" ("account_id");



CREATE INDEX "account_holder_user_id_idx" ON "public"."account_holder" USING "btree" ("user_id");



CREATE INDEX "account_ledger_id_idx" ON "public"."account" USING "btree" ("ledger_id");



CREATE INDEX "api_token_ledger_id_idx" ON "public"."api_token" USING "btree" ("ledger_id");



CREATE INDEX "api_token_user_created_idx" ON "public"."api_token" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "app_user_current_ledger_id_idx" ON "public"."app_user" USING "btree" ("current_ledger_id") WHERE ("current_ledger_id" IS NOT NULL);



CREATE INDEX "auth_otp_attempt_purpose_email_send_success_created_at_idx" ON "public"."auth_otp_attempt" USING "btree" ("purpose", "email_hash", "created_at" DESC) WHERE (("attempt_type" = 'send'::"text") AND ("result" = 'success'::"text"));



CREATE INDEX "auth_otp_attempt_purpose_email_verify_failure_created_at_idx" ON "public"."auth_otp_attempt" USING "btree" ("purpose", "email_hash", "created_at" DESC) WHERE ("attempt_type" = 'verify_failure'::"text");



CREATE INDEX "auth_otp_attempt_purpose_ip_availability_check_created_at_idx" ON "public"."auth_otp_attempt" USING "btree" ("purpose", "ip_hash", "created_at" DESC) WHERE ("attempt_type" = 'availability_check'::"text");



CREATE INDEX "auth_otp_attempt_purpose_ip_send_success_created_at_idx" ON "public"."auth_otp_attempt" USING "btree" ("purpose", "ip_hash", "created_at" DESC) WHERE (("attempt_type" = 'send'::"text") AND ("result" = 'success'::"text"));



CREATE INDEX "budget_active_idx" ON "public"."budget" USING "btree" ("ledger_id", "budget_month", "category_id") WHERE ("is_archived" = false);



CREATE UNIQUE INDEX "budget_active_unique" ON "public"."budget" USING "btree" ("ledger_id", "category_id", "budget_month", "scope") WHERE ("is_archived" = false);



CREATE INDEX "budget_category_id_idx" ON "public"."budget" USING "btree" ("ledger_id", "category_id");



CREATE INDEX "budget_ledger_month_idx" ON "public"."budget" USING "btree" ("ledger_id", "budget_month");



CREATE UNIQUE INDEX "category_active_child_name_unique" ON "public"."category" USING "btree" ("ledger_id", "parent_id", "type", "lower"("name")) WHERE (("parent_id" IS NOT NULL) AND ("is_archived" = false));



CREATE INDEX "category_active_idx" ON "public"."category" USING "btree" ("ledger_id", "type", "parent_id", "sort_order", "id") WHERE ("is_archived" = false);



CREATE UNIQUE INDEX "category_active_root_name_unique" ON "public"."category" USING "btree" ("ledger_id", "type", "lower"("name")) WHERE (("parent_id" IS NULL) AND ("is_archived" = false));



CREATE INDEX "category_ledger_parent_idx" ON "public"."category" USING "btree" ("ledger_id", "parent_id", "sort_order", "id");



CREATE UNIQUE INDEX "category_ledger_system_key_unique" ON "public"."category" USING "btree" ("ledger_id", "system_key") WHERE ("system_key" IS NOT NULL);



CREATE INDEX "client_request_ledger_id_idx" ON "public"."client_request" USING "btree" ("ledger_id");



CREATE INDEX "exchange_rate_currency_date_idx" ON "public"."exchange_rate" USING "btree" ("currency", "rate_date" DESC);



CREATE INDEX "import_job_ledger_created_idx" ON "public"."import_job" USING "btree" ("ledger_id", "created_at" DESC, "id");



CREATE UNIQUE INDEX "import_job_one_running_per_ledger" ON "public"."import_job" USING "btree" ("ledger_id") WHERE ("status" = 'running'::"text");



CREATE INDEX "import_job_unit_status_idx" ON "public"."import_job_unit" USING "btree" ("job_id", "status", "seq");



CREATE INDEX "ledger_active_idx" ON "public"."ledger" USING "btree" ("id") WHERE ("is_archived" = false);



CREATE INDEX "ledger_activity_api_token_id_idx" ON "public"."ledger_activity" USING "btree" ("api_token_id") WHERE ("api_token_id" IS NOT NULL);



CREATE INDEX "ledger_activity_created_idx" ON "public"."ledger_activity" USING "btree" ("created_at");



CREATE INDEX "ledger_activity_ledger_created_idx" ON "public"."ledger_activity" USING "btree" ("ledger_id", "created_at" DESC, "id" DESC);



CREATE INDEX "ledger_activity_target_target_idx" ON "public"."ledger_activity_target" USING "btree" ("target_type", "target_id");



CREATE INDEX "ledger_activity_undo_of_idx" ON "public"."ledger_activity" USING "btree" ("undo_of") WHERE ("undo_of" IS NOT NULL);



CREATE INDEX "ledger_entity_activity_state_ledger_idx" ON "public"."ledger_entity_activity_state" USING "btree" ("ledger_id");



CREATE INDEX "ledger_invite_ledger_id_created_at_idx" ON "public"."ledger_invite" USING "btree" ("ledger_id", "created_at" DESC);



CREATE UNIQUE INDEX "ledger_invite_one_pending_placeholder" ON "public"."ledger_invite" USING "btree" ("placeholder_id") WHERE (("placeholder_id" IS NOT NULL) AND ("accepted_at" IS NULL) AND ("revoked_at" IS NULL));



CREATE INDEX "ledger_invite_placeholder_id_idx" ON "public"."ledger_invite" USING "btree" ("placeholder_id") WHERE ("placeholder_id" IS NOT NULL);



CREATE INDEX "ledger_member_active_ledger_user_idx" ON "public"."ledger_member" USING "btree" ("ledger_id", "user_id") WHERE ("status" = 'active'::"text");



CREATE UNIQUE INDEX "ledger_member_active_owner_unique" ON "public"."ledger_member" USING "btree" ("ledger_id") WHERE (("role" = 'owner'::"text") AND ("status" = 'active'::"text"));



CREATE INDEX "ledger_member_display_setting_ledger_id_idx" ON "public"."ledger_member_display_setting" USING "btree" ("ledger_id");



CREATE INDEX "ledger_member_display_setting_user_id_idx" ON "public"."ledger_member_display_setting" USING "btree" ("user_id");



CREATE UNIQUE INDEX "ledger_member_not_removed_user_unique" ON "public"."ledger_member" USING "btree" ("ledger_id", "user_id") WHERE ("status" <> 'removed'::"text");



CREATE INDEX "ledger_member_user_id_active_idx" ON "public"."ledger_member" USING "btree" ("user_id") WHERE ("status" = 'active'::"text");



CREATE INDEX "ledger_member_user_id_idx" ON "public"."ledger_member" USING "btree" ("user_id");



CREATE UNIQUE INDEX "ledger_owner_in_progress_setup_key" ON "public"."ledger" USING "btree" ("owner_user_id") WHERE (("setup_status" = 'in_progress'::"text") AND (NOT "is_archived"));



CREATE INDEX "ledger_owner_user_id_idx" ON "public"."ledger" USING "btree" ("owner_user_id");



CREATE INDEX "ledger_placeholder_member_claimed_by_idx" ON "public"."ledger_placeholder_member" USING "btree" ("claimed_by") WHERE ("claimed_by" IS NOT NULL);



CREATE UNIQUE INDEX "ledger_placeholder_member_unclaimed_name_unique" ON "public"."ledger_placeholder_member" USING "btree" ("ledger_id", "display_name" COLLATE "C") WHERE ("claimed_by" IS NULL);



CREATE INDEX "merchant_active_idx" ON "public"."merchant" USING "btree" ("ledger_id", "sort_order", "id") WHERE ("is_archived" = false);



CREATE UNIQUE INDEX "merchant_active_name_unique" ON "public"."merchant" USING "btree" ("ledger_id", "lower"("name")) WHERE ("is_archived" = false);



CREATE INDEX "merchant_alias_active_alias_search_idx" ON "public"."merchant_alias" USING "gin" ("lower"("alias") "public"."gin_trgm_ops") WHERE ("is_archived" = false);



CREATE UNIQUE INDEX "merchant_alias_active_alias_unique" ON "public"."merchant_alias" USING "btree" ("merchant_id", "lower"("alias")) WHERE ("is_archived" = false);



CREATE INDEX "merchant_alias_active_idx" ON "public"."merchant_alias" USING "btree" ("merchant_id", "sort_order", "id") WHERE ("is_archived" = false);



CREATE UNIQUE INDEX "merchant_alias_single_preferred_idx" ON "public"."merchant_alias" USING "btree" ("merchant_id") WHERE (("is_preferred" = true) AND ("is_archived" = false));



CREATE INDEX "merchant_ledger_id_idx" ON "public"."merchant" USING "btree" ("ledger_id");



CREATE INDEX "merchant_tag_links_tag_id_idx" ON "public"."merchant_tag_links" USING "btree" ("tag_id", "merchant_id");



CREATE UNIQUE INDEX "merchant_tags_active_name_unique" ON "public"."merchant_tags" USING "btree" ("ledger_id", "lower"("name")) WHERE ("is_archived" = false);



CREATE INDEX "merchant_tags_active_order_idx" ON "public"."merchant_tags" USING "btree" ("ledger_id", "sort_order", "id") WHERE ("is_archived" = false);



CREATE INDEX "recurring_entry_auto_idx" ON "public"."recurring_entry" USING "btree" ("due_action") WHERE ("due_action" = 'auto'::"text");



CREATE INDEX "recurring_entry_ledger_idx" ON "public"."recurring_entry" USING "btree" ("ledger_id", "created_at");



CREATE INDEX "temporary_memo_file_user_created_idx" ON "public"."temporary_memo_file" USING "btree" ("user_id", "created_at", "id");



CREATE INDEX "transaction_attachment_pending_cleanup_idx" ON "public"."transaction_attachment" USING "btree" ("created_at", "id") WHERE ("transaction_record_id" IS NULL);



CREATE INDEX "transaction_attachment_record_order_idx" ON "public"."transaction_attachment" USING "btree" ("ledger_id", "transaction_record_id", "sort_order");



CREATE INDEX "transaction_attachment_storage_deletion_created_idx" ON "public"."transaction_attachment_storage_deletion" USING "btree" ("created_at", "id");



CREATE INDEX "transaction_item_account_id_idx" ON "public"."transaction_item" USING "btree" ("ledger_id", "account_id", "created_at" DESC, "id" DESC);



CREATE INDEX "transaction_item_category_id_idx" ON "public"."transaction_item" USING "btree" ("ledger_id", "category_id") WHERE ("category_id" IS NOT NULL);



CREATE INDEX "transaction_item_ledger_record_id_idx" ON "public"."transaction_item" USING "btree" ("ledger_id", "transaction_record_id");



CREATE INDEX "transaction_item_record_id_idx" ON "public"."transaction_item" USING "btree" ("transaction_record_id", "sort_order", "id");



CREATE INDEX "transaction_item_refund_link_refunded_item_idx" ON "public"."transaction_item_refund_link" USING "btree" ("ledger_id", "refunded_item_id");



CREATE INDEX "transaction_item_reimbursement_link_target_idx" ON "public"."transaction_item_reimbursement_link" USING "btree" ("ledger_id", "target_expense_item_id");



CREATE INDEX "transaction_item_special_status_idx" ON "public"."transaction_item" USING "btree" ("ledger_id", "special_status", "transaction_record_id");



CREATE INDEX "transaction_payment_account_idx" ON "public"."transaction_payment" USING "btree" ("ledger_id", "account_id", "transaction_record_id");



CREATE INDEX "transaction_payment_record_idx" ON "public"."transaction_payment" USING "btree" ("transaction_record_id", "sort_order", "id");



CREATE INDEX "transaction_record_active_expense_income_idx" ON "public"."transaction_record" USING "btree" ("ledger_id", "transaction_at" DESC, "id" DESC) WHERE (("status" = 'active'::"text") AND ("type" = ANY (ARRAY['expense'::"text", 'income'::"text"])));



CREATE INDEX "transaction_record_active_idx" ON "public"."transaction_record" USING "btree" ("ledger_id", "transaction_at" DESC, "id" DESC) WHERE ("status" = 'active'::"text");



CREATE INDEX "transaction_record_activity_state_ledger_idx" ON "public"."transaction_record_activity_state" USING "btree" ("ledger_id");



CREATE INDEX "transaction_record_created_by_created_at_idx" ON "public"."transaction_record" USING "btree" ("created_by", "created_at") WHERE ("status" = 'active'::"text");



CREATE INDEX "transaction_record_ledger_transaction_at_idx" ON "public"."transaction_record" USING "btree" ("ledger_id", "transaction_at" DESC, "id" DESC);



CREATE INDEX "transaction_record_merchant_entry_idx" ON "public"."transaction_record" USING "btree" ("ledger_id", "merchant_id", "transaction_at" DESC, "created_at" DESC, "id" DESC) WHERE ("status" = 'active'::"text");



CREATE INDEX "transaction_record_merchant_id_idx" ON "public"."transaction_record" USING "btree" ("merchant_id") WHERE ("merchant_id" IS NOT NULL);



CREATE CONSTRAINT TRIGGER "account_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."account" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "account_currency_locked_by_transactions" BEFORE UPDATE OF "currency" ON "public"."account" FOR EACH ROW WHEN (("new"."currency" IS DISTINCT FROM "old"."currency")) EXECUTE FUNCTION "public"."prevent_account_currency_change_with_transactions"();



CREATE CONSTRAINT TRIGGER "account_holder_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."account_holder" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "account_holder_name_scope_refresh" AFTER INSERT OR DELETE OR UPDATE ON "public"."account_holder" FOR EACH ROW EXECUTE FUNCTION "public"."refresh_account_name_scope"();



CREATE OR REPLACE TRIGGER "account_holder_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."account_holder" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE OR REPLACE TRIGGER "account_holder_set_updated_at" BEFORE UPDATE ON "public"."account_holder" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "account_holder_validate_active_member" BEFORE INSERT OR UPDATE ON "public"."account_holder" FOR EACH ROW EXECUTE FUNCTION "public"."validate_account_holder_active_member"();



CREATE OR REPLACE TRIGGER "account_name_scope_refresh" AFTER INSERT OR UPDATE OF "ledger_id", "name", "type", "currency", "is_archived" ON "public"."account" FOR EACH ROW EXECUTE FUNCTION "public"."refresh_account_name_scope"();



CREATE OR REPLACE TRIGGER "account_prevent_direct_balance_update" BEFORE UPDATE ON "public"."account" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_direct_account_balance_update"();



CREATE OR REPLACE TRIGGER "account_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."account" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE OR REPLACE TRIGGER "account_set_initial_current_balance" BEFORE INSERT ON "public"."account" FOR EACH ROW EXECUTE FUNCTION "public"."set_account_initial_current_balance"();



CREATE OR REPLACE TRIGGER "account_set_updated_at" BEFORE UPDATE ON "public"."account" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "app_user_set_updated_at" BEFORE UPDATE ON "public"."app_user" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "app_user_validate_current_ledger" BEFORE INSERT OR UPDATE OF "current_ledger_id" ON "public"."app_user" FOR EACH ROW EXECUTE FUNCTION "public"."validate_app_user_current_ledger"();



CREATE OR REPLACE TRIGGER "budget_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."budget" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE OR REPLACE TRIGGER "budget_set_updated_at" BEFORE UPDATE ON "public"."budget" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "budget_validate_category" BEFORE INSERT OR UPDATE ON "public"."budget" FOR EACH ROW EXECUTE FUNCTION "public"."validate_budget_category"();



CREATE CONSTRAINT TRIGGER "category_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."category" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "category_guard_system" BEFORE INSERT OR DELETE OR UPDATE ON "public"."category" FOR EACH ROW EXECUTE FUNCTION "public"."guard_system_category"();



CREATE OR REPLACE TRIGGER "category_prevent_used_type_change" BEFORE UPDATE OF "type" ON "public"."category" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_used_category_type_change"();



CREATE OR REPLACE TRIGGER "category_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."category" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE OR REPLACE TRIGGER "category_set_updated_at" BEFORE UPDATE ON "public"."category" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "category_validate_parent" BEFORE INSERT OR UPDATE ON "public"."category" FOR EACH ROW EXECUTE FUNCTION "public"."validate_category_parent"();



CREATE OR REPLACE TRIGGER "enqueue_deleted_transaction_attachment" AFTER DELETE ON "public"."transaction_attachment" FOR EACH ROW EXECUTE FUNCTION "public"."enqueue_transaction_attachment_deletion"();



CREATE OR REPLACE TRIGGER "guard_discount_link_target" BEFORE INSERT OR UPDATE ON "public"."transaction_item_refund_link" FOR EACH ROW EXECUTE FUNCTION "public"."guard_discount_link_target"();



CREATE OR REPLACE TRIGGER "guard_discount_link_target" BEFORE INSERT OR UPDATE ON "public"."transaction_item_reimbursement_link" FOR EACH ROW EXECUTE FUNCTION "public"."guard_discount_link_target"();



CREATE OR REPLACE TRIGGER "guard_transaction_item_discount" BEFORE INSERT OR UPDATE OF "amount", "category_id", "special_status", "manually_settled" ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."guard_transaction_item_discount"();



CREATE OR REPLACE TRIGGER "import_job_capture_activity" AFTER UPDATE OF "finished_at", "undone_at" ON "public"."import_job" FOR EACH ROW EXECUTE FUNCTION "public"."capture_import_job_activity"();



CREATE OR REPLACE TRIGGER "import_job_unit_forget_activity" AFTER UPDATE OF "transaction_record_id" ON "public"."import_job_unit" FOR EACH ROW EXECUTE FUNCTION "public"."forget_import_job_unit_activity"();



CREATE OR REPLACE TRIGGER "import_job_unit_record_import_source" AFTER UPDATE OF "transaction_record_id" ON "public"."import_job_unit" FOR EACH ROW EXECUTE FUNCTION "public"."record_import_job_unit_source"();



CREATE CONSTRAINT TRIGGER "ledger_capture_activity" AFTER INSERT OR UPDATE ON "public"."ledger" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_setting_activity_trigger"();



CREATE OR REPLACE TRIGGER "ledger_delete_activity" AFTER DELETE ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."delete_ledger_activity_on_ledger_delete"();



CREATE OR REPLACE TRIGGER "ledger_guard_setup_state" BEFORE UPDATE OF "setup_status", "setup_step", "setup_draft" ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."guard_ledger_setup_state"();



CREATE CONSTRAINT TRIGGER "ledger_invite_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."ledger_invite" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_setting_activity_trigger"();



CREATE OR REPLACE TRIGGER "ledger_member_assign_default_display_color" AFTER INSERT OR UPDATE OF "status" ON "public"."ledger_member" FOR EACH ROW EXECUTE FUNCTION "public"."assign_ledger_member_default_display_color"();



CREATE CONSTRAINT TRIGGER "ledger_member_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."ledger_member" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_setting_activity_trigger"();



CREATE OR REPLACE TRIGGER "ledger_member_display_setting_cleanup_on_member_leave" AFTER UPDATE OF "status" ON "public"."ledger_member" FOR EACH ROW EXECUTE FUNCTION "public"."cleanup_ledger_member_display_setting_on_member_leave"();



CREATE OR REPLACE TRIGGER "ledger_member_display_setting_prevent_identity_change" BEFORE UPDATE ON "public"."ledger_member_display_setting" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_ledger_member_display_setting_identity_change"();



CREATE OR REPLACE TRIGGER "ledger_member_display_setting_set_audit_user" BEFORE INSERT OR UPDATE ON "public"."ledger_member_display_setting" FOR EACH ROW EXECUTE FUNCTION "public"."set_ledger_member_display_setting_audit_user"();



CREATE OR REPLACE TRIGGER "ledger_member_display_setting_set_updated_at" BEFORE UPDATE ON "public"."ledger_member_display_setting" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "ledger_member_display_setting_validate_member" BEFORE INSERT OR UPDATE ON "public"."ledger_member_display_setting" FOR EACH ROW EXECUTE FUNCTION "public"."validate_ledger_member_display_setting_member"();



CREATE OR REPLACE TRIGGER "ledger_member_prevent_identity_change" BEFORE UPDATE ON "public"."ledger_member" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_ledger_member_identity_change"();



CREATE OR REPLACE TRIGGER "ledger_member_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."ledger_member" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_member_management_permission"();



CREATE OR REPLACE TRIGGER "ledger_member_set_updated_at" BEFORE UPDATE ON "public"."ledger_member" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "ledger_require_management_permission" BEFORE DELETE OR UPDATE ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('id');



CREATE OR REPLACE TRIGGER "ledger_set_updated_at" BEFORE UPDATE ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "ledger_system_categories_on_completion" AFTER UPDATE OF "setup_status" ON "public"."ledger" FOR EACH ROW WHEN ((("new"."setup_status" = 'completed'::"text") AND ("old"."setup_status" IS DISTINCT FROM "new"."setup_status"))) EXECUTE FUNCTION "public"."initialize_system_categories_after_setup"();



CREATE OR REPLACE TRIGGER "ledger_validate_multi_account_payment_disable" BEFORE UPDATE OF "multi_account_payment_enabled" ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_disable_multi_account_payment_with_records"();



CREATE OR REPLACE TRIGGER "ledger_validate_special_status_disable" BEFORE UPDATE OF "transaction_item_special_status_enabled" ON "public"."ledger" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_disable_special_status_with_active_items"();



CREATE CONSTRAINT TRIGGER "merchant_alias_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."merchant_alias" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "merchant_alias_prevent_identity_change" BEFORE UPDATE ON "public"."merchant_alias" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_merchant_alias_identity_change"();



CREATE OR REPLACE TRIGGER "merchant_alias_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."merchant_alias" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_merchant_alias_management_permission"();



CREATE OR REPLACE TRIGGER "merchant_alias_set_updated_at" BEFORE UPDATE ON "public"."merchant_alias" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE CONSTRAINT TRIGGER "merchant_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."merchant" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "merchant_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."merchant" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE OR REPLACE TRIGGER "merchant_set_updated_at" BEFORE UPDATE ON "public"."merchant" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE CONSTRAINT TRIGGER "merchant_tag_links_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."merchant_tag_links" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "merchant_tag_links_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."merchant_tag_links" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_merchant_tag_link_management_permission"();



CREATE OR REPLACE TRIGGER "merchant_tag_links_validate_ledger" BEFORE INSERT OR UPDATE ON "public"."merchant_tag_links" FOR EACH ROW EXECUTE FUNCTION "public"."validate_merchant_tag_link_ledger"();



CREATE CONSTRAINT TRIGGER "merchant_tags_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."merchant_tags" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_entity_activity_trigger"();



CREATE OR REPLACE TRIGGER "merchant_tags_require_management_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."merchant_tags" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_ledger_management_permission"('ledger_id');



CREATE CONSTRAINT TRIGGER "recurring_entry_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."recurring_entry" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_setting_activity_trigger"();



CREATE OR REPLACE TRIGGER "recurring_entry_set_updated_at" BEFORE UPDATE ON "public"."recurring_entry" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE CONSTRAINT TRIGGER "refund_income_system_category_link" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_refund_link" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."check_income_system_category_link"();



CREATE CONSTRAINT TRIGGER "reimbursement_income_system_category_link" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_reimbursement_link" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."check_income_system_category_link"();



CREATE CONSTRAINT TRIGGER "transaction_attachment_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_attachment" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE CONSTRAINT TRIGGER "transaction_item_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE OR REPLACE TRIGGER "transaction_item_freeze_linked_mutation" BEFORE UPDATE OF "amount", "category_id" ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."validate_linked_transaction_item_mutation"();



CREATE OR REPLACE TRIGGER "transaction_item_guard_balance_adjustment" BEFORE INSERT OR DELETE OR UPDATE ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."guard_balance_adjustment_item"();



CREATE CONSTRAINT TRIGGER "transaction_item_income_system_category_link" AFTER INSERT OR UPDATE ON "public"."transaction_item" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."check_income_system_category_link"();



CREATE OR REPLACE TRIGGER "transaction_item_prevent_linked_delete" BEFORE DELETE ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."validate_linked_transaction_item_mutation"();



CREATE CONSTRAINT TRIGGER "transaction_item_refund_link_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_refund_link" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE OR REPLACE TRIGGER "transaction_item_refund_link_recalculate_target_status" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_refund_link" FOR EACH ROW EXECUTE FUNCTION "public"."recalculate_refund_link_target_status"();



CREATE CONSTRAINT TRIGGER "transaction_item_reimbursement_link_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_reimbursement_link" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE OR REPLACE TRIGGER "transaction_item_reimbursement_link_recalculate_target_status" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_item_reimbursement_link" FOR EACH ROW EXECUTE FUNCTION "public"."recalculate_reimbursement_link_target_status"();



CREATE OR REPLACE TRIGGER "transaction_item_reimbursement_link_validate" BEFORE INSERT OR UPDATE ON "public"."transaction_item_reimbursement_link" FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_item_reimbursement_link"();



CREATE OR REPLACE TRIGGER "transaction_item_require_write_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_transaction_child_permission"();



CREATE OR REPLACE TRIGGER "transaction_item_set_updated_at" BEFORE UPDATE ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "transaction_item_validate_category_shape" BEFORE INSERT OR UPDATE OF "ledger_id", "transaction_record_id", "account_id", "category_id", "balance_delta" ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_item_category_shape"();



CREATE OR REPLACE TRIGGER "transaction_item_validate_manually_settled" BEFORE INSERT OR UPDATE OF "manually_settled", "category_id" ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_item_manually_settled"();



CREATE OR REPLACE TRIGGER "transaction_item_validate_special_status" BEFORE UPDATE OF "special_status", "category_id" ON "public"."transaction_item" FOR EACH ROW WHEN ((("old"."special_status" IS DISTINCT FROM "new"."special_status") OR ("old"."category_id" IS DISTINCT FROM "new"."category_id"))) EXECUTE FUNCTION "public"."validate_transaction_item_special_status"();



CREATE OR REPLACE TRIGGER "transaction_item_validate_special_status_insert" BEFORE INSERT ON "public"."transaction_item" FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_item_special_status"();



CREATE CONSTRAINT TRIGGER "transaction_payment_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_payment" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE CONSTRAINT TRIGGER "transaction_record_capture_activity" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_record" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."capture_transaction_activity_trigger"();



CREATE OR REPLACE TRIGGER "transaction_record_guard_balance_adjustment" BEFORE INSERT OR UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."guard_balance_adjustment_record"();



CREATE OR REPLACE TRIGGER "transaction_record_mark_api_token" BEFORE INSERT OR UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."mark_transaction_record_api_token"();



CREATE OR REPLACE TRIGGER "transaction_record_normalize_type_for_compat" BEFORE INSERT OR UPDATE OF "type" ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."normalize_transaction_record_type_for_compat"();



CREATE OR REPLACE TRIGGER "transaction_record_prevent_linked_void" BEFORE UPDATE OF "status" ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_linked_transaction_void"();



CREATE OR REPLACE TRIGGER "transaction_record_recalculate_link_targets" AFTER UPDATE OF "status" ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."recalculate_targets_for_income_status_change"();



CREATE OR REPLACE TRIGGER "transaction_record_register_client_request" AFTER INSERT OR UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."register_client_request"();



CREATE OR REPLACE TRIGGER "transaction_record_require_write_permission" BEFORE INSERT OR DELETE OR UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_transaction_record_permission"();



CREATE OR REPLACE TRIGGER "transaction_record_set_updated_at" BEFORE UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "transaction_record_sync_recurring_occurrence" AFTER UPDATE OF "status" ON "public"."transaction_record" FOR EACH ROW WHEN (("old"."status" IS DISTINCT FROM "new"."status")) EXECUTE FUNCTION "public"."sync_recurring_occurrence_on_record_status"();



CREATE OR REPLACE TRIGGER "transaction_record_validate" BEFORE INSERT OR UPDATE ON "public"."transaction_record" FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_record"();



CREATE CONSTRAINT TRIGGER "validate_transaction_record_discount" AFTER INSERT OR DELETE OR UPDATE OF "amount", "category_id" ON "public"."transaction_item" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_record_discount"();



CREATE CONSTRAINT TRIGGER "validate_transaction_record_payments" AFTER INSERT OR DELETE OR UPDATE OF "amount", "category_id", "transaction_record_id" ON "public"."transaction_item" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_record_payments"();



CREATE CONSTRAINT TRIGGER "validate_transaction_record_payments" AFTER INSERT OR DELETE OR UPDATE ON "public"."transaction_payment" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_record_payments"();



CREATE CONSTRAINT TRIGGER "validate_transaction_record_payments" AFTER UPDATE OF "type", "status" ON "public"."transaction_record" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "public"."validate_transaction_record_payments"();



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_account_same_ledger_fk" FOREIGN KEY ("account_id", "ledger_id") REFERENCES "public"."account"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_placeholder_same_ledger_fk" FOREIGN KEY ("placeholder_id", "ledger_id") REFERENCES "public"."ledger_placeholder_member"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."account_holder"
    ADD CONSTRAINT "account_holder_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."account_name_scope"
    ADD CONSTRAINT "account_name_scope_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."account"
    ADD CONSTRAINT "account_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."api_token"
    ADD CONSTRAINT "api_token_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."api_token"
    ADD CONSTRAINT "api_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_current_ledger_id_fkey" FOREIGN KEY ("current_ledger_id") REFERENCES "public"."ledger"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."app_user"
    ADD CONSTRAINT "app_user_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_category_same_ledger_fk" FOREIGN KEY ("category_id", "ledger_id") REFERENCES "public"."category"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."budget"
    ADD CONSTRAINT "budget_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_parent_same_ledger_fk" FOREIGN KEY ("parent_id", "ledger_id") REFERENCES "public"."category"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."category"
    ADD CONSTRAINT "category_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."client_request"
    ADD CONSTRAINT "client_request_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."import_job"
    ADD CONSTRAINT "import_job_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."import_job"
    ADD CONSTRAINT "import_job_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."import_job_unit"
    ADD CONSTRAINT "import_job_unit_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."import_job"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."import_job_unit"
    ADD CONSTRAINT "import_job_unit_transaction_record_id_fkey" FOREIGN KEY ("transaction_record_id") REFERENCES "public"."transaction_record"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."app_user"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_api_token_id_fkey" FOREIGN KEY ("api_token_id") REFERENCES "public"."api_token"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."ledger_activity_target"
    ADD CONSTRAINT "ledger_activity_target_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "public"."ledger_activity"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_undo_of_fkey" FOREIGN KEY ("undo_of") REFERENCES "public"."ledger_activity"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."ledger_activity"
    ADD CONSTRAINT "ledger_activity_undone_by_fkey" FOREIGN KEY ("undone_by") REFERENCES "public"."app_user"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."ledger"
    ADD CONSTRAINT "ledger_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger"
    ADD CONSTRAINT "ledger_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_accepted_by_fkey" FOREIGN KEY ("accepted_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_inviter_user_id_fkey" FOREIGN KEY ("inviter_user_id") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_placeholder_same_ledger_fk" FOREIGN KEY ("placeholder_id", "ledger_id") REFERENCES "public"."ledger_placeholder_member"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_invite"
    ADD CONSTRAINT "ledger_invite_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member_display_setting"
    ADD CONSTRAINT "ledger_member_display_setting_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_removed_by_fkey" FOREIGN KEY ("removed_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_member"
    ADD CONSTRAINT "ledger_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger"
    ADD CONSTRAINT "ledger_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."ledger_placeholder_member"
    ADD CONSTRAINT "ledger_placeholder_member_claimed_by_fkey" FOREIGN KEY ("claimed_by") REFERENCES "public"."app_user"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_placeholder_member"
    ADD CONSTRAINT "ledger_placeholder_member_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger_placeholder_member"
    ADD CONSTRAINT "ledger_placeholder_member_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."ledger"
    ADD CONSTRAINT "ledger_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant_alias"
    ADD CONSTRAINT "merchant_alias_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant_alias"
    ADD CONSTRAINT "merchant_alias_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant_alias"
    ADD CONSTRAINT "merchant_alias_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchant"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."merchant_alias"
    ADD CONSTRAINT "merchant_alias_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."merchant_tag_links"
    ADD CONSTRAINT "merchant_tag_links_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchant"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."merchant_tag_links"
    ADD CONSTRAINT "merchant_tag_links_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "public"."merchant_tags"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."merchant_tags"
    ADD CONSTRAINT "merchant_tags_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant_tags"
    ADD CONSTRAINT "merchant_tags_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."merchant_tags"
    ADD CONSTRAINT "merchant_tags_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."merchant"
    ADD CONSTRAINT "merchant_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."recurring_entry"
    ADD CONSTRAINT "recurring_entry_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recurring_entry"
    ADD CONSTRAINT "recurring_entry_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recurring_entry_occurrence"
    ADD CONSTRAINT "recurring_entry_occurrence_recurring_entry_id_fkey" FOREIGN KEY ("recurring_entry_id") REFERENCES "public"."recurring_entry"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recurring_entry_occurrence"
    ADD CONSTRAINT "recurring_entry_occurrence_transaction_record_id_fkey" FOREIGN KEY ("transaction_record_id") REFERENCES "public"."transaction_record"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."temporary_memo_file"
    ADD CONSTRAINT "temporary_memo_file_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."temporary_memo"
    ADD CONSTRAINT "temporary_memo_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_attachment"
    ADD CONSTRAINT "transaction_attachment_transaction_record_id_fkey" FOREIGN KEY ("transaction_record_id") REFERENCES "public"."transaction_record"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_account_same_ledger_fk" FOREIGN KEY ("account_id", "ledger_id") REFERENCES "public"."account"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_category_same_ledger_fk" FOREIGN KEY ("category_id", "ledger_id") REFERENCES "public"."category"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_record_same_ledger_fk" FOREIGN KEY ("transaction_record_id", "ledger_id") REFERENCES "public"."transaction_record"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_refund_income_item_id_fkey" FOREIGN KEY ("refund_income_item_id") REFERENCES "public"."transaction_item"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item_refund_link"
    ADD CONSTRAINT "transaction_item_refund_link_refunded_item_id_fkey" FOREIGN KEY ("refunded_item_id") REFERENCES "public"."transaction_item"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item_reimbursement_link"
    ADD CONSTRAINT "transaction_item_reimbursement_link_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."transaction_item_reimbursement_link"
    ADD CONSTRAINT "transaction_item_reimbursement_link_income_same_ledger_fk" FOREIGN KEY ("reimbursement_income_item_id", "ledger_id") REFERENCES "public"."transaction_item"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item_reimbursement_link"
    ADD CONSTRAINT "transaction_item_reimbursement_link_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_item_reimbursement_link"
    ADD CONSTRAINT "transaction_item_reimbursement_link_target_same_ledger_fk" FOREIGN KEY ("target_expense_item_id", "ledger_id") REFERENCES "public"."transaction_item"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_item"
    ADD CONSTRAINT "transaction_item_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_payment"
    ADD CONSTRAINT "transaction_payment_account_same_ledger_fk" FOREIGN KEY ("account_id", "ledger_id") REFERENCES "public"."account"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_payment"
    ADD CONSTRAINT "transaction_payment_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_payment"
    ADD CONSTRAINT "transaction_payment_record_same_ledger_fk" FOREIGN KEY ("transaction_record_id", "ledger_id") REFERENCES "public"."transaction_record"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_record_activity_state"
    ADD CONSTRAINT "transaction_record_activity_state_transaction_record_id_fkey" FOREIGN KEY ("transaction_record_id") REFERENCES "public"."transaction_record"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."app_user"("id");



ALTER TABLE ONLY "public"."transaction_record_import_source"
    ADD CONSTRAINT "transaction_record_import_source_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_record_import_source"
    ADD CONSTRAINT "transaction_record_import_source_transaction_record_id_fkey" FOREIGN KEY ("transaction_record_id") REFERENCES "public"."transaction_record"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_ledger_id_fkey" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_merchant_same_ledger_fk" FOREIGN KEY ("merchant_id", "ledger_id") REFERENCES "public"."merchant"("id", "ledger_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."transaction_record"
    ADD CONSTRAINT "transaction_record_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."app_user"("id");



ALTER TABLE "public"."account" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."account_holder" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "account_holder_delete_admin" ON "public"."account_holder" FOR DELETE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "account_holder_insert_admin" ON "public"."account_holder" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "account_holder_select_active_ledger_member" ON "public"."account_holder" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."ledger_member" "lm"
     JOIN "public"."app_user" "au" ON (("au"."id" = "lm"."user_id")))
  WHERE (("lm"."ledger_id" = "account_holder"."ledger_id") AND ("lm"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("lm"."status" = 'active'::"text") AND ("au"."status" = 'active'::"text")))));



CREATE POLICY "account_holder_update_admin" ON "public"."account_holder" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "account_insert_admin" ON "public"."account" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



ALTER TABLE "public"."account_name_scope" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "account_select_active_member" ON "public"."account" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



CREATE POLICY "account_update_admin" ON "public"."account" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



ALTER TABLE "public"."api_token" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "api_token_owner_insert" ON "public"."api_token" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND "public"."current_user_is_active_ledger_member"("ledger_id") AND (("expires_at" IS NULL) OR ("expires_at" > "now"()))));



CREATE POLICY "api_token_owner_read" ON "public"."api_token" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



CREATE POLICY "api_token_owner_revoke" ON "public"."api_token" FOR UPDATE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND ("revoked_at" IS NULL))) WITH CHECK ((("user_id" = "auth"."uid"()) AND ("revoked_at" IS NOT NULL)));



ALTER TABLE "public"."app_user" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "app_user_select_self_or_same_ledger_member" ON "public"."app_user" FOR SELECT TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ("public"."current_app_user_is_active"() AND (EXISTS ( SELECT 1
   FROM ("public"."ledger_member" "lm_self"
     JOIN "public"."ledger_member" "lm_target" ON (("lm_target"."ledger_id" = "lm_self"."ledger_id")))
  WHERE (("lm_self"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("lm_self"."status" = 'active'::"text") AND ("lm_target"."user_id" = "app_user"."id") AND ("lm_target"."status" = 'active'::"text")))))));



CREATE POLICY "app_user_update_self" ON "public"."app_user" FOR UPDATE TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."current_app_user_is_active"())) WITH CHECK ((("id" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'active'::"text")));



ALTER TABLE "public"."auth_otp_attempt" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."budget" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "budget_insert_admin" ON "public"."budget" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "budget_select_active_member" ON "public"."budget" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



CREATE POLICY "budget_update_admin" ON "public"."budget" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



ALTER TABLE "public"."category" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "category_insert_admin" ON "public"."category" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "category_select_active_member" ON "public"."category" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



CREATE POLICY "category_update_admin" ON "public"."category" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



ALTER TABLE "public"."client_request" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."exchange_rate" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "exchange_rate_authenticated_read" ON "public"."exchange_rate" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."import_job" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "import_job_own_writable_ledger" ON "public"."import_job" TO "authenticated" USING ((("created_by" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."current_user_can_write_ledger"("ledger_id"))) WITH CHECK ((("created_by" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."current_user_can_write_ledger"("ledger_id")));



ALTER TABLE "public"."import_job_unit" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "import_job_unit_own_job" ON "public"."import_job_unit" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."import_job" "job"
  WHERE (("job"."id" = "import_job_unit"."job_id") AND ("job"."created_by" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."current_user_can_write_ledger"("job"."ledger_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."import_job" "job"
  WHERE (("job"."id" = "import_job_unit"."job_id") AND ("job"."created_by" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."current_user_can_write_ledger"("job"."ledger_id")))));



ALTER TABLE "public"."ledger" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ledger_activity" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ledger_activity_member_read" ON "public"."ledger_activity" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



ALTER TABLE "public"."ledger_activity_target" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ledger_activity_target_member_read" ON "public"."ledger_activity_target" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."ledger_activity" "a"
  WHERE (("a"."id" = "ledger_activity_target"."activity_id") AND "public"."current_user_is_active_ledger_member"("a"."ledger_id")))));



ALTER TABLE "public"."ledger_deletion_context" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ledger_entity_activity_state" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ledger_invite" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ledger_member" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ledger_member_accept_own_invitation" ON "public"."ledger_member" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'invited'::"text") AND "public"."current_app_user_is_active"())) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'active'::"text") AND ("joined_at" IS NOT NULL) AND ("removed_at" IS NULL) AND ("removed_by" IS NULL) AND "public"."current_app_user_is_active"()));



ALTER TABLE "public"."ledger_member_display_setting" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ledger_member_display_setting_insert_owner_admin" ON "public"."ledger_member_display_setting" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_member_display_setting"("ledger_id"));



CREATE POLICY "ledger_member_display_setting_select_active_member" ON "public"."ledger_member_display_setting" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



CREATE POLICY "ledger_member_display_setting_update_owner_admin" ON "public"."ledger_member_display_setting" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_member_display_setting"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_member_display_setting"("ledger_id"));



CREATE POLICY "ledger_member_insert_admin" ON "public"."ledger_member" FOR INSERT TO "authenticated" WITH CHECK (("public"."current_user_can_manage_ledger"("ledger_id") AND ("role" = ANY (ARRAY['admin'::"text", 'member'::"text", 'viewer'::"text"])) AND ("status" = 'invited'::"text") AND ("invited_by" = ( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "ledger_member_select_same_ledger_or_self" ON "public"."ledger_member" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."current_user_is_active_ledger_member"("ledger_id")));



ALTER TABLE "public"."ledger_placeholder_member" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ledger_placeholder_member_select_active_member" ON "public"."ledger_placeholder_member" FOR SELECT TO "authenticated" USING ("public"."current_user_has_ledger_role"("ledger_id", ARRAY['owner'::"text", 'admin'::"text", 'member'::"text", 'viewer'::"text"]));



CREATE POLICY "ledger_select_active_member" ON "public"."ledger" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("id"));



CREATE POLICY "ledger_update_admin" ON "public"."ledger" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("id")) WITH CHECK ("public"."current_user_can_manage_ledger"("id"));



ALTER TABLE "public"."merchant" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."merchant_alias" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "merchant_alias_insert_admin" ON "public"."merchant_alias" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."merchant" "m"
  WHERE (("m"."id" = "merchant_alias"."merchant_id") AND ("m"."is_archived" = false) AND "public"."current_user_can_manage_ledger"("m"."ledger_id")))));



CREATE POLICY "merchant_alias_select_active_member" ON "public"."merchant_alias" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."merchant" "m"
  WHERE (("m"."id" = "merchant_alias"."merchant_id") AND "public"."current_user_is_active_ledger_member"("m"."ledger_id")))));



CREATE POLICY "merchant_alias_update_admin" ON "public"."merchant_alias" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."merchant" "m"
  WHERE (("m"."id" = "merchant_alias"."merchant_id") AND "public"."current_user_can_manage_ledger"("m"."ledger_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."merchant" "m"
  WHERE (("m"."id" = "merchant_alias"."merchant_id") AND ("m"."is_archived" = false) AND "public"."current_user_can_manage_ledger"("m"."ledger_id")))));



CREATE POLICY "merchant_insert_admin" ON "public"."merchant" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "merchant_select_active_member" ON "public"."merchant" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



ALTER TABLE "public"."merchant_tag_links" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "merchant_tag_links_delete_manager" ON "public"."merchant_tag_links" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."merchant" "m"
     JOIN "public"."merchant_tags" "mt" ON ((("mt"."id" = "merchant_tag_links"."tag_id") AND ("mt"."ledger_id" = "m"."ledger_id"))))
  WHERE (("m"."id" = "merchant_tag_links"."merchant_id") AND "public"."current_user_can_manage_ledger"("m"."ledger_id")))));



CREATE POLICY "merchant_tag_links_insert_manager" ON "public"."merchant_tag_links" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."merchant" "m"
     JOIN "public"."merchant_tags" "mt" ON ((("mt"."id" = "merchant_tag_links"."tag_id") AND ("mt"."ledger_id" = "m"."ledger_id"))))
  WHERE (("m"."id" = "merchant_tag_links"."merchant_id") AND "public"."current_user_can_manage_ledger"("m"."ledger_id")))));



CREATE POLICY "merchant_tag_links_select_active_member" ON "public"."merchant_tag_links" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."merchant" "m"
     JOIN "public"."merchant_tags" "mt" ON ((("mt"."id" = "merchant_tag_links"."tag_id") AND ("mt"."ledger_id" = "m"."ledger_id"))))
  WHERE (("m"."id" = "merchant_tag_links"."merchant_id") AND "public"."current_user_is_active_ledger_member"("m"."ledger_id")))));



ALTER TABLE "public"."merchant_tags" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "merchant_tags_insert_manager" ON "public"."merchant_tags" FOR INSERT TO "authenticated" WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "merchant_tags_select_active_member" ON "public"."merchant_tags" FOR SELECT TO "authenticated" USING ((("is_archived" = false) AND "public"."current_user_is_active_ledger_member"("ledger_id")));



CREATE POLICY "merchant_tags_update_manager" ON "public"."merchant_tags" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



CREATE POLICY "merchant_update_admin" ON "public"."merchant" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_manage_ledger"("ledger_id")) WITH CHECK ("public"."current_user_can_manage_ledger"("ledger_id"));



ALTER TABLE "public"."recurring_entry" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "recurring_entry_member_read" ON "public"."recurring_entry" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



ALTER TABLE "public"."recurring_entry_occurrence" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "recurring_entry_occurrence_member_read" ON "public"."recurring_entry_occurrence" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."recurring_entry" "e"
  WHERE (("e"."id" = "recurring_entry_occurrence"."recurring_entry_id") AND "public"."current_user_is_active_ledger_member"("e"."ledger_id")))));



CREATE POLICY "recurring_entry_occurrence_writer_insert" ON "public"."recurring_entry_occurrence" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."recurring_entry" "e"
  WHERE (("e"."id" = "recurring_entry_occurrence"."recurring_entry_id") AND "public"."current_user_can_write_ledger"("e"."ledger_id")))));



CREATE POLICY "recurring_entry_owner_delete" ON "public"."recurring_entry" FOR DELETE TO "authenticated" USING (("public"."current_user_can_write_ledger"("ledger_id") AND (("created_by" = "auth"."uid"()) OR "public"."current_user_has_ledger_role"("ledger_id", ARRAY['owner'::"text", 'admin'::"text"]))));



CREATE POLICY "recurring_entry_owner_update" ON "public"."recurring_entry" FOR UPDATE TO "authenticated" USING (("public"."current_user_can_write_ledger"("ledger_id") AND (("created_by" = "auth"."uid"()) OR "public"."current_user_has_ledger_role"("ledger_id", ARRAY['owner'::"text", 'admin'::"text"])))) WITH CHECK ("public"."current_user_can_write_ledger"("ledger_id"));



CREATE POLICY "recurring_entry_writer_insert" ON "public"."recurring_entry" FOR INSERT TO "authenticated" WITH CHECK ((("created_by" = "auth"."uid"()) AND "public"."current_user_can_write_ledger"("ledger_id")));



ALTER TABLE "public"."temporary_memo" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."temporary_memo_file" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "temporary_memo_file_delete_own" ON "public"."temporary_memo_file" FOR DELETE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "temporary_memo_file_insert_own_pending" ON "public"."temporary_memo_file" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'pending'::"text")));



CREATE POLICY "temporary_memo_file_select_own" ON "public"."temporary_memo_file" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "temporary_memo_insert_own" ON "public"."temporary_memo" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "temporary_memo_select_own" ON "public"."temporary_memo" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "temporary_memo_update_own" ON "public"."temporary_memo" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."transaction_attachment" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_attachment_select_active_member" ON "public"."transaction_attachment" FOR SELECT TO "authenticated" USING (("ledger_id" IN ( SELECT "public"."current_user_active_ledger_ids"() AS "current_user_active_ledger_ids")));



ALTER TABLE "public"."transaction_attachment_storage_deletion" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."transaction_item" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_item_insert_authorized" ON "public"."transaction_item" FOR INSERT TO "authenticated" WITH CHECK (("public"."current_user_can_mutate_transaction"("ledger_id", "transaction_record_id") AND (("account_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."account" "a"
  WHERE (("a"."id" = "transaction_item"."account_id") AND ("a"."ledger_id" = "transaction_item"."ledger_id") AND ("a"."is_archived" = false))))) AND (("category_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."category" "c"
  WHERE (("c"."id" = "transaction_item"."category_id") AND ("c"."ledger_id" = "transaction_item"."ledger_id") AND ("c"."is_archived" = false)))))));



ALTER TABLE "public"."transaction_item_refund_link" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_item_refund_link_select_active_member" ON "public"."transaction_item_refund_link" FOR SELECT TO "authenticated" USING (("ledger_id" IN ( SELECT "public"."current_user_active_ledger_ids"() AS "current_user_active_ledger_ids")));



ALTER TABLE "public"."transaction_item_reimbursement_link" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_item_reimbursement_link_select_active_member" ON "public"."transaction_item_reimbursement_link" FOR SELECT TO "authenticated" USING (("ledger_id" IN ( SELECT "public"."current_user_active_ledger_ids"() AS "current_user_active_ledger_ids")));



CREATE POLICY "transaction_item_select_active_record" ON "public"."transaction_item" FOR SELECT TO "authenticated" USING ((("ledger_id" IN ( SELECT "public"."current_user_active_ledger_ids"() AS "current_user_active_ledger_ids")) AND (EXISTS ( SELECT 1
   FROM "public"."transaction_record" "tr"
  WHERE (("tr"."id" = "transaction_item"."transaction_record_id") AND ("tr"."ledger_id" = "transaction_item"."ledger_id") AND ("tr"."status" = 'active'::"text"))))));



CREATE POLICY "transaction_item_update_authorized" ON "public"."transaction_item" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_mutate_transaction"("ledger_id", "transaction_record_id")) WITH CHECK (("public"."current_user_can_mutate_transaction"("ledger_id", "transaction_record_id") AND (("account_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."account" "a"
  WHERE (("a"."id" = "transaction_item"."account_id") AND ("a"."ledger_id" = "transaction_item"."ledger_id") AND ("a"."is_archived" = false))))) AND (("category_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."category" "c"
  WHERE (("c"."id" = "transaction_item"."category_id") AND ("c"."ledger_id" = "transaction_item"."ledger_id") AND ("c"."is_archived" = false)))))));



ALTER TABLE "public"."transaction_payment" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_payment_select_active_record" ON "public"."transaction_payment" FOR SELECT TO "authenticated" USING (("public"."current_user_is_active_ledger_member"("ledger_id") AND (EXISTS ( SELECT 1
   FROM "public"."transaction_record" "tr"
  WHERE (("tr"."id" = "transaction_payment"."transaction_record_id") AND ("tr"."ledger_id" = "transaction_payment"."ledger_id") AND ("tr"."status" = 'active'::"text"))))));



ALTER TABLE "public"."transaction_record" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."transaction_record_activity_state" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."transaction_record_import_source" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "transaction_record_import_source_member_read" ON "public"."transaction_record_import_source" FOR SELECT TO "authenticated" USING ("public"."current_user_is_active_ledger_member"("ledger_id"));



CREATE POLICY "transaction_record_insert_writer" ON "public"."transaction_record" FOR INSERT TO "authenticated" WITH CHECK (("public"."current_user_can_write_ledger"("ledger_id") AND ("status" = 'active'::"text") AND ("created_by" = ( SELECT "auth"."uid"() AS "uid")) AND (("merchant_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."merchant" "m"
  WHERE (("m"."id" = "transaction_record"."merchant_id") AND ("m"."ledger_id" = "transaction_record"."ledger_id") AND ("m"."is_archived" = false)))))));



CREATE POLICY "transaction_record_select_active_member" ON "public"."transaction_record" FOR SELECT TO "authenticated" USING ((("status" = 'active'::"text") AND ("ledger_id" IN ( SELECT "public"."current_user_active_ledger_ids"() AS "current_user_active_ledger_ids"))));



CREATE POLICY "transaction_record_update_authorized" ON "public"."transaction_record" FOR UPDATE TO "authenticated" USING ("public"."current_user_can_mutate_transaction"("ledger_id", "id")) WITH CHECK (("public"."current_user_can_mutate_transaction"("ledger_id", "id") AND ((NOT ("created_by" IS DISTINCT FROM ( SELECT "auth"."uid"() AS "uid"))) OR "public"."current_user_can_manage_ledger"("ledger_id"))));



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."abandon_ledger_setup"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."abandon_ledger_setup"("p_ledger_id" "uuid") TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."ledger_member" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_member" TO "service_role";



REVOKE ALL ON FUNCTION "public"."accept_ledger_invitation"("p_ledger_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."accept_ledger_invitation"("p_ledger_member_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."accept_ledger_invite"("p_token" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."accept_ledger_invite"("p_token" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."account_has_transactions"("p_ledger_id" "uuid", "p_account_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."add_merchant_presets"("p_ledger_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_merchant_presets"("p_ledger_id" "uuid", "p_payload" "jsonb") TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."account" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."account" TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_account_balance_delta"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_delta" numeric, "p_updated_by" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_account_balance_delta"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_delta" numeric, "p_updated_by" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_manual_settlement_to_expense"("p_ledger_id" "uuid", "p_target_id" "uuid", "p_manually_settled" boolean, "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."apply_transaction_item_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_item" "jsonb", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."archive_merchant_tag"("p_ledger_id" "uuid", "p_tag_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."archive_merchant_tag"("p_ledger_id" "uuid", "p_tag_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."assign_ledger_member_default_display_color"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."authenticate_api_token"("p_token_hash" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."authenticate_api_token"("p_token_hash" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."bootstrap_ledger_owner_member"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."calculate_transaction_item_remaining_offset_amount"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_entity_activity"("p_target_type" "text", "p_target_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_entity_activity_trigger"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_import_job_activity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_setting_activity"("p_target_type" "text", "p_target_id" "uuid", "p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_setting_activity_trigger"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_transaction_activity_trigger"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_transaction_record_activity"("p_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."check_income_system_category_link"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."cleanup_ledger_activity"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cleanup_ledger_activity"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."clear_transaction_item_income_links"("p_ledger_id" "uuid", "p_income_item_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."commit_ledger_setup"("p_ledger_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text", "p_living_region" "text", "p_step" integer, "p_draft" "jsonb", "p_complete" boolean, "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."commit_ledger_setup"("p_ledger_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text", "p_living_region" "text", "p_step" integer, "p_draft" "jsonb", "p_complete" boolean, "p_payload" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."complete_ledger_setup"("p_ledger_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_ledger_setup"("p_ledger_id" "uuid", "p_payload" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."confirm_temporary_memo_file_upload"("p_file_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."confirm_temporary_memo_file_upload"("p_file_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."confirm_transaction_attachment_upload"("p_ledger_id" "uuid", "p_attachment_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."confirm_transaction_attachment_upload"("p_ledger_id" "uuid", "p_attachment_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."convert_ledger_amount"("p_amount" numeric, "p_ledger_rate" numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."convert_ledger_amount"("p_amount" numeric, "p_ledger_rate" numeric) TO "authenticated";
GRANT ALL ON FUNCTION "public"."convert_ledger_amount"("p_amount" numeric, "p_ledger_rate" numeric) TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_account_with_holders"("p_ledger_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_initial_balance" numeric, "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_account_with_holders"("p_ledger_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_initial_balance" numeric, "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_signed_delta" numeric, "p_transaction_at" timestamp with time zone, "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_signed_delta" numeric, "p_transaction_at" timestamp with time zone, "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_ledger_invite_v2"("p_ledger_id" "uuid", "p_role" "text", "p_placeholder_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_ledger_invite_v2"("p_ledger_id" "uuid", "p_role" "text", "p_placeholder_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_ledger_placeholder_member"("p_ledger_id" "uuid", "p_display_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_ledger_placeholder_member"("p_ledger_id" "uuid", "p_display_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ledger_setup_draft_max_bytes"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ledger_setup_draft_max_bytes"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."ledger_setup_draft_max_bytes"() TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."ledger" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger" TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_ledger_with_owner"("p_name" "text", "p_base_currency" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."create_ledger_with_owner_settings"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_ledger_with_owner_settings"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_merchant_tag"("p_ledger_id" "uuid", "p_name" "text", "p_icon" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_merchant_tag"("p_ledger_id" "uuid", "p_name" "text", "p_icon" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_merchant_with_tags"("p_ledger_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_preferred_alias" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_merchant_with_tags"("p_ledger_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_preferred_alias" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_recurring_entry_transaction"("p_recurring_entry_id" "uuid", "p_due_date" "date", "p_transaction_at" timestamp with time zone, "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_recurring_entry_transaction"("p_recurring_entry_id" "uuid", "p_due_date" "date", "p_transaction_at" timestamp with time zone, "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_transaction"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_transaction_locked_impl"("p_ledger_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."create_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_app_user_is_active"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_app_user_is_active"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_client_request_id"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."current_user_active_ledger_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_active_ledger_ids"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_can_manage_ledger"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_can_manage_ledger"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_can_manage_member_display_setting"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_can_manage_member_display_setting"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_can_mutate_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_can_mutate_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_can_write_ledger"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_can_write_ledger"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_has_ledger_role"("p_ledger_id" "uuid", "p_roles" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_has_ledger_role"("p_ledger_id" "uuid", "p_roles" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."current_user_is_active_ledger_member"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."current_user_is_active_ledger_member"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_expired_import_jobs"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_expired_import_jobs"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."delete_ledger"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_ledger"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_ledger_activity_on_ledger_delete"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."delete_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_transaction_attachment_draft"("p_ledger_id" "uuid", "p_attachment_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_transaction_attachment_draft"("p_ledger_id" "uuid", "p_attachment_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."enforce_ledger_management_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enforce_ledger_member_management_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enforce_merchant_alias_management_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enforce_merchant_tag_link_management_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enforce_transaction_child_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enforce_transaction_record_permission"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."enqueue_transaction_attachment_deletion"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ensure_ledger_placeholder_members"("p_ledger_id" "uuid", "p_display_names" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_ledger_placeholder_members"("p_ledger_id" "uuid", "p_display_names" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."entry_habit_tier"("p_record_id" "uuid", "p_created_by" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."entry_habit_tier"("p_record_id" "uuid", "p_created_by" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."exchange_rate_on"("p_from" "text", "p_to" "text", "p_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."exchange_rate_on"("p_from" "text", "p_to" "text", "p_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."exchange_rate_on"("p_from" "text", "p_to" "text", "p_date" "date") TO "service_role";



REVOKE ALL ON FUNCTION "public"."exchange_rate_with_date"("p_from" "text", "p_to" "text", "p_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."exchange_rate_with_date"("p_from" "text", "p_to" "text", "p_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."exchange_rate_with_date"("p_from" "text", "p_to" "text", "p_date" "date") TO "service_role";



REVOKE ALL ON FUNCTION "public"."forget_import_job_unit_activity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."get_applied_client_request"("p_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_applied_client_request"("p_request_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_current_user_setup_ledger"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_current_user_setup_ledger"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_ledger_default_root_categories"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_ledger_default_root_categories"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_ledger_invite_preview"("p_token" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_ledger_invite_preview"("p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_ledger_invite_preview"("p_token" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_next_ledger_member_display_color"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."get_or_create_transfer_fee_category"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."get_own_entry_time_span"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_own_entry_time_span"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."guard_balance_adjustment_item"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."guard_balance_adjustment_record"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."guard_ledger_setup_state"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."guard_system_category"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."import_job_active_records"("p_job_id" "uuid", "p_ledger_id" "uuid") FROM PUBLIC;



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."import_job" TO "authenticated";



REVOKE ALL ON FUNCTION "public"."import_job_activity_summary"("p_job" "public"."import_job") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."import_job_linked_income_records"("p_job_id" "uuid", "p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."import_job_undo_available"("p_job" "public"."import_job") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."import_job_undo_summary"("p_job_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."import_job_undo_summary"("p_job_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."initialize_ledger_default_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."initialize_ledger_default_data"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."initialize_ledger_default_data_without_merchant_tags"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."initialize_ledger_system_categories"("p_ledger_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."initialize_system_categories_after_setup"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."is_email_registered"("p_email" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_email_registered"("p_email" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_stored_website_icon_url"("p_icon_url" "text", "p_website_url" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."is_valid_transfer_amount"("p_amount" numeric) FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."keep_api_connection_warm"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."keep_api_connection_warm"() TO "anon";
GRANT ALL ON FUNCTION "public"."keep_api_connection_warm"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ledger_active_member_display_name_exists"("p_ledger_id" "uuid", "p_display_name" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_activity_filter_group"("p_target_type" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_activity_log_only_type"("p_target_type" "text") FROM PUBLIC;



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_activity_target" TO "service_role";
GRANT SELECT ON TABLE "public"."ledger_activity_target" TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ledger_activity_target_undo_phase"("p_target" "public"."ledger_activity_target") FROM PUBLIC;



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_activity" TO "service_role";
GRANT SELECT ON TABLE "public"."ledger_activity" TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ledger_activity_target_undo_status"("p_activity" "public"."ledger_activity", "p_target" "public"."ledger_activity_target") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_activity_undo_days"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ledger_activity_undo_days"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."ledger_activity_undo_days"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ledger_default_categories"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_deletion_allows_delete"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ledger_deletion_allows_delete"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ledger_entity_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_entity_activity_summary"("p_target_type" "text", "p_snapshot" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_id_in_recurring_entry"("p_ledger_id" "uuid", "p_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_id_in_undoable_activity"("p_ledger_id" "uuid", "p_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_setting_activity_snapshot"("p_target_type" "text", "p_target_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_setting_activity_summary"("p_snapshot" "jsonb", "p_fallback" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_setup_abandonment_allows_delete"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_setup_completion_allows_insert"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."ledger_setup_is_completed"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."list_account_ids_with_transactions"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_account_ids_with_transactions"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_category_record_counts"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_category_record_counts"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_current_user_ledger_display_names"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_current_user_ledger_display_names"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_dashboard_account_usage_counts"("p_ledger_id" "uuid", "p_previous_month_start" timestamp with time zone, "p_current_month_start" timestamp with time zone, "p_next_month_start" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_dashboard_account_usage_counts"("p_ledger_id" "uuid", "p_previous_month_start" timestamp with time zone, "p_current_month_start" timestamp with time zone, "p_next_month_start" timestamp with time zone) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_merchant_record_counts"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_merchant_record_counts"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_orphan_import_job_files"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_orphan_import_job_files"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."list_pending_ledger_invites"("p_ledger_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_pending_ledger_invites"("p_ledger_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_filtered_transaction_page"("p_ledger_id" "uuid", "p_scope" "text", "p_query" "text", "p_merchant_priority_id" "uuid", "p_special_statuses" "text"[], "p_settled" boolean, "p_offset" integer, "p_limit" integer, "p_history_merchant_id" "uuid", "p_link_kind" "text", "p_month" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_filtered_transaction_page"("p_ledger_id" "uuid", "p_scope" "text", "p_query" "text", "p_merchant_priority_id" "uuid", "p_special_statuses" "text"[], "p_settled" boolean, "p_offset" integer, "p_limit" integer, "p_history_merchant_id" "uuid", "p_link_kind" "text", "p_month" "date") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_frequent_transaction_merchants"("p_ledger_id" "uuid", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_frequent_transaction_merchants"("p_ledger_id" "uuid", "p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_item_note_categories"("p_ledger_id" "uuid", "p_notes" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_item_note_categories"("p_ledger_id" "uuid", "p_notes" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_ledger_activities"("p_ledger_id" "uuid", "p_limit" integer, "p_before_created_at" timestamp with time zone, "p_before_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_day" "date", "p_time_zone" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_ledger_activities"("p_ledger_id" "uuid", "p_limit" integer, "p_before_created_at" timestamp with time zone, "p_before_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_day" "date", "p_time_zone" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_ledger_activity_day_counts"("p_ledger_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_time_zone" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_ledger_activity_day_counts"("p_ledger_id" "uuid", "p_actor_user_id" "uuid", "p_target_type" "text", "p_time_zone" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_merchant_entry_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_merchant_entry_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_merchant_item_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_merchant_item_history"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_merchant_repeat_records"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_months" integer, "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_merchant_repeat_records"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_months" integer, "p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_transaction_group_summaries_with_special_status"("p_ledger_id" "uuid", "p_group_by" "text", "p_date_start" timestamp with time zone, "p_date_end" timestamp with time zone, "p_record_type" "text", "p_merchant_id" "uuid", "p_account_id" "uuid", "p_parent_category_id" "uuid", "p_category_id" "uuid", "p_member_id" "uuid", "p_special_statuses" "text"[], "p_offset" integer, "p_limit" integer, "p_holder_id" "text", "p_query" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_transaction_group_summaries_with_special_status"("p_ledger_id" "uuid", "p_group_by" "text", "p_date_start" timestamp with time zone, "p_date_end" timestamp with time zone, "p_record_type" "text", "p_merchant_id" "uuid", "p_account_id" "uuid", "p_parent_category_id" "uuid", "p_category_id" "uuid", "p_member_id" "uuid", "p_special_statuses" "text"[], "p_offset" integer, "p_limit" integer, "p_holder_id" "text", "p_query" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."load_transaction_offset_entry"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_kind" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."load_transaction_offset_entry"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_kind" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."lock_account_holder_placeholders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_placeholder_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."lock_current_user_setup_ledger"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."lock_ledger_placeholder_management"("p_ledger_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."merge_categories"("p_ledger_id" "uuid", "p_keep_category_id" "uuid", "p_remove_category_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."merge_categories"("p_ledger_id" "uuid", "p_keep_category_id" "uuid", "p_remove_category_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."merge_merchant_into_preset"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_payload" "jsonb", "p_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."merge_merchant_into_preset"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_payload" "jsonb", "p_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."merge_merchants"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_target_merchant_id" "uuid", "p_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."merge_merchants"("p_ledger_id" "uuid", "p_source_merchant_id" "uuid", "p_target_merchant_id" "uuid", "p_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."move_category_to_parent"("p_ledger_id" "uuid", "p_category_id" "uuid", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."move_category_to_parent"("p_ledger_id" "uuid", "p_category_id" "uuid", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."normalize_ledger_placeholder_name"("p_display_name" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."normalize_transaction_record_type_for_compat"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."prevent_account_currency_change_with_transactions"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."prevent_disable_multi_account_payment_with_records"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."prevent_disable_special_status_with_active_items"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."prevent_used_category_type_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."purge_deleted_ledger_data"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."purge_deleted_ledger_data"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."recalculate_refund_link_target_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."recalculate_reimbursement_link_target_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."recalculate_targets_for_income_status_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."recalculate_transaction_item_settlement_status"("p_ledger_id" "uuid", "p_target_expense_item_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."record_account_initial_balance"("p_account_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."record_import_job_unit_source"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."refresh_account_name_scope"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."register_client_request"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."rename_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid", "p_display_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rename_ledger_placeholder_member"("p_ledger_id" "uuid", "p_placeholder_id" "uuid", "p_display_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_categories"("p_ledger_id" "uuid", "p_type" "text", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_categories"("p_ledger_id" "uuid", "p_type" "text", "p_parent_id" "uuid", "p_category_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_merchant_tags"("p_ledger_id" "uuid", "p_tag_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_merchant_tags"("p_ledger_id" "uuid", "p_tag_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_merchants"("p_ledger_id" "uuid", "p_merchant_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_merchants"("p_ledger_id" "uuid", "p_merchant_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."replace_transaction_payments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_payments" "jsonb", "p_user_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."request_locale"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."request_transaction_attachment_upload"("p_ledger_id" "uuid", "p_byte_size" integer, "p_width" integer, "p_height" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."request_transaction_attachment_upload"("p_ledger_id" "uuid", "p_byte_size" integer, "p_width" integer, "p_height" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."require_own_import_job"("p_job_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."restore_transaction_record"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."restore_transaction_record_attachments"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_snapshot" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."revert_entity_snapshot"("p_target_type" "text", "p_target_id" "uuid", "p_before" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."revert_transaction_record_references"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."revert_transaction_record_update"("p_ledger_id" "uuid", "p_record_id" "uuid", "p_before" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."revoke_ledger_invite"("p_ledger_id" "uuid", "p_invite_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."revoke_ledger_invite"("p_ledger_id" "uuid", "p_invite_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_entity_archived"("p_target_type" "text", "p_target_id" "uuid", "p_archived" boolean) FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."sync_account_name_scope"("p_account_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."sync_recurring_occurrence_on_record_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."sync_transaction_attachments"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_attachment_ids" "uuid"[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_currency_decimal_places"("p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_currency_decimal_places"("p_currency" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_currency_decimal_places"("p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."transaction_item_payload_note"("p_item" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_link_allocations"("p_ledger_id" "uuid", "p_target_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_link_allocations"("p_ledger_id" "uuid", "p_target_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_link_allocations"("p_ledger_id" "uuid", "p_target_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."transaction_link_allocations_for_targets"("p_ledger_id" "uuid", "p_target_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_link_allocations_for_targets"("p_ledger_id" "uuid", "p_target_ids" "uuid"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_link_allocations_for_targets"("p_ledger_id" "uuid", "p_target_ids" "uuid"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."transaction_offset_merchant_history"("p_ledger_id" "uuid", "p_kind" "text", "p_source_merchant_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_payment_account_ids"("p_ledger_id" "uuid", "p_payments" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_record_activity_reference_only"("p_before" "jsonb", "p_after" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_record_activity_snapshot"("p_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_record_activity_summary"("p_snapshot" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_record_currency"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."transaction_record_local_date"("p_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_record_local_date"("p_at" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_record_local_date"("p_at" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."transaction_search_matched_records"("p_ledger_id" "uuid", "p_query" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_search_matched_records"("p_ledger_id" "uuid", "p_query" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_search_matched_records"("p_ledger_id" "uuid", "p_query" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."transaction_time_group_key"("p_group_by" "text", "p_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transaction_time_group_key"("p_group_by" "text", "p_at" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."transaction_time_group_key"("p_group_by" "text", "p_at" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."transfer_items_consistent"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."undo_import_job"("p_job_id" "uuid", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."undo_import_job"("p_job_id" "uuid", "p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."undo_ledger_activity"("p_activity_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."undo_ledger_activity"("p_activity_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_account_with_balance_adjustment"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_target_balance" numeric, "p_adjustment_note" "text", "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[], "p_is_disabled" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_account_with_balance_adjustment"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_target_balance" numeric, "p_adjustment_note" "text", "p_placeholder_id" "uuid", "p_website_url" "text", "p_icon_url" "text", "p_card_last_digits" "text"[], "p_is_disabled" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_account_with_holders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_account_with_holders"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_placeholder_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_balance_adjustment_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_current_user_display_name"("p_display_name" "text", "p_sync_ledger_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_current_user_display_name"("p_display_name" "text", "p_sync_ledger_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_ledger_member_settings"("p_ledger_id" "uuid", "p_member_user_id" "uuid", "p_display_name" "text", "p_display_color" "text", "p_role" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_ledger_member_settings"("p_ledger_id" "uuid", "p_member_user_id" "uuid", "p_display_name" "text", "p_display_color" "text", "p_role" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_sibling_items" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_sibling_items" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_attachment_ids" "uuid"[], "p_sibling_items" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_linked_transaction_edit"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_merchant_id" "uuid", "p_note" "text", "p_item_updates" "jsonb", "p_payments" "jsonb", "p_expected_record_updated_at" timestamp with time zone, "p_attachment_ids" "uuid"[], "p_sibling_items" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_linked_transaction_item"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_linked_transaction_item_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_item_id" "uuid", "p_expected_updated_at" timestamp with time zone, "p_amount" numeric, "p_category_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_merchant_with_tags"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_archived_alias_ids" "uuid"[], "p_preferred_alias" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_merchant_with_tags"("p_ledger_id" "uuid", "p_merchant_id" "uuid", "p_name" "text", "p_website_url" "text", "p_icon_url" "text", "p_note" "text", "p_tag_ids" "uuid"[], "p_added_aliases" "text"[], "p_archived_alias_ids" "uuid"[], "p_preferred_alias" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text", "p_attachment_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_type" "text", "p_transaction_at" timestamp with time zone, "p_items" "jsonb", "p_payments" "jsonb", "p_merchant_id" "uuid", "p_note" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_transfer_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid", "p_transaction_at" timestamp with time zone, "p_amount" numeric, "p_from_account_id" "uuid", "p_to_account_id" "uuid", "p_note" "text", "p_to_amount" numeric, "p_fee_amount" numeric) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."upsert_ledger_member_display_setting"("p_ledger_id" "uuid", "p_user_id" "uuid", "p_display_name" "text", "p_display_color" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_account_holder_active_member"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_income_system_category_link"("p_ledger_id" "uuid", "p_income_item_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_ledger_basic_info"("p_name" "text", "p_base_currency" "text", "p_display_name" "text", "p_display_color" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_ledger_setup_completion_payload"("p_payload" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_linked_transaction_item_mutation"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_item_category_shape"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_item_manually_settled"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_item_reimbursement_link"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_item_special_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_record_discount"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."validate_transaction_record_payments"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."void_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."void_transaction"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."void_transaction_locked_impl"("p_ledger_id" "uuid", "p_transaction_record_id" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."void_transactions"("p_ledger_id" "uuid", "p_transaction_record_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."void_transactions"("p_ledger_id" "uuid", "p_transaction_record_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."warm_api_connections"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."website_icon_object_key"("p_website_url" "text") FROM PUBLIC;



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."account_holder" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."account_holder" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."account_holder" TO "service_role";



GRANT SELECT ON TABLE "public"."account_ledger_rate" TO "authenticated";
GRANT SELECT ON TABLE "public"."account_ledger_rate" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."api_token" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("user_id"),INSERT("user_id") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("ledger_id"),INSERT("ledger_id") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("name"),INSERT("name") ON TABLE "public"."api_token" TO "authenticated";



GRANT INSERT("token_hash") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("token_prefix"),INSERT("token_prefix") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("can_write"),INSERT("can_write") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("expires_at"),INSERT("expires_at") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("last_used_at") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("revoked_at"),UPDATE("revoked_at") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."api_token" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."app_user" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_user" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."auth_otp_attempt" TO "service_role";



GRANT ALL ON SEQUENCE "public"."auth_otp_attempt_id_seq" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."budget" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."budget" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."category" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."category" TO "service_role";



GRANT SELECT ON TABLE "public"."exchange_rate" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."exchange_rate" TO "service_role";



GRANT SELECT,INSERT,UPDATE ON TABLE "public"."import_job_unit" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_entity_activity_state" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_invite" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."ledger_member_display_setting" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_member_display_setting" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ledger_placeholder_member" TO "service_role";
GRANT SELECT ON TABLE "public"."ledger_placeholder_member" TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."merchant" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."merchant" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."merchant_alias" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."merchant_alias" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."merchant_alias" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."merchant_tag_links" TO "service_role";
GRANT SELECT,INSERT,DELETE ON TABLE "public"."merchant_tag_links" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."merchant_tags" TO "service_role";
GRANT SELECT,INSERT ON TABLE "public"."merchant_tags" TO "authenticated";



GRANT UPDATE("name") ON TABLE "public"."merchant_tags" TO "authenticated";



GRANT UPDATE("icon") ON TABLE "public"."merchant_tags" TO "authenticated";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."recurring_entry" TO "authenticated";
GRANT SELECT ON TABLE "public"."recurring_entry" TO "service_role";



GRANT SELECT ON TABLE "public"."recurring_entry_occurrence" TO "authenticated";
GRANT SELECT ON TABLE "public"."recurring_entry_occurrence" TO "service_role";



GRANT INSERT("recurring_entry_id") ON TABLE "public"."recurring_entry_occurrence" TO "authenticated";



GRANT INSERT("due_date") ON TABLE "public"."recurring_entry_occurrence" TO "authenticated";



GRANT INSERT("status") ON TABLE "public"."recurring_entry_occurrence" TO "authenticated";



GRANT INSERT("transaction_record_id") ON TABLE "public"."recurring_entry_occurrence" TO "authenticated";



GRANT SELECT,INSERT,UPDATE ON TABLE "public"."temporary_memo" TO "authenticated";



GRANT SELECT,INSERT,DELETE ON TABLE "public"."temporary_memo_file" TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."transaction_item" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item" TO "service_role";



GRANT SELECT ON TABLE "public"."transaction_payment" TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."transaction_record" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_record" TO "service_role";



GRANT SELECT ON TABLE "public"."transaction_account_movement" TO "authenticated";



GRANT SELECT ON TABLE "public"."transaction_attachment" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."transaction_attachment" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."transaction_attachment_storage_deletion" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_refund_link" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_refund_link" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_refund_link" TO "service_role";



GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."transaction_item_reimbursement_link" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."transaction_item_reimbursement_link" TO "authenticated";
GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."transaction_item_reimbursement_link" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_with_refund" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_with_refund" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_with_refund" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_with_refund_and_manual_settlement" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_item_with_refund_and_manual_settlement" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."transaction_record_activity_state" TO "service_role";



GRANT SELECT ON TABLE "public"."transaction_record_import_source" TO "authenticated";



GRANT SELECT ON TABLE "public"."transaction_record_ledger_rate" TO "authenticated";
GRANT SELECT ON TABLE "public"."transaction_record_ledger_rate" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";

-- 应用维护的非 public 对象：auth.users trigger
CREATE OR REPLACE TRIGGER "on_auth_user_created" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "public"."handle_new_auth_user"();
