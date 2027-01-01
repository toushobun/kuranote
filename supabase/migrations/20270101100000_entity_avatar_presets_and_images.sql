-- Issue #1149 第 2 步：商家 / 账户头像增加预设图标与自己的图片。
-- - 头像仍存在 icon_url 一列：网站图标（website-icons 的 https 地址）、自己的图片（entity-avatars 的 https 地址），
--   以及预设图标 `kura:<图标 key>`。约束放宽为「https 地址或 kura:小写 key」；已有数据都是 https 地址或 null，满足新约束。
-- - 自己的图片存公开 bucket entity-avatars（路径 = 账本 id/随机名），只由服务端 service role 写入，不建前端写入策略。
-- - 账户头像不再要求必须填了网址：新增与修改账户 RPC 直接保存传入的头像（修改时仍只在传了网址参数时一起更新）。
--   地址来源由服务端校验（只认本账本的图片、清单里的预设图标、该官网的网站图标）。
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('entity-avatars', 'entity-avatars', true, 262144, array['image/webp', 'image/jpeg'])
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

alter table public.account drop constraint account_icon_url_check;
alter table public.account add constraint account_icon_url_check
    check (icon_url is null or icon_url ~ '^https://' or icon_url ~ '^kura:[a-z0-9-]+$');

alter table public.merchant drop constraint merchant_icon_url_check;
alter table public.merchant add constraint merchant_icon_url_check
    check (icon_url is null or icon_url ~ '^https://' or icon_url ~ '^kura:[a-z0-9-]+$');

CREATE OR REPLACE FUNCTION "public"."create_account_with_holders"("p_ledger_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_initial_balance" numeric, "p_holder_user_ids" "uuid"[] DEFAULT '{}'::"uuid"[], "p_placeholder_id" "uuid" DEFAULT NULL::"uuid", "p_website_url" "text" DEFAULT NULL::"text", "p_icon_url" "text" DEFAULT NULL::"text") RETURNS "uuid"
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

CREATE OR REPLACE FUNCTION "public"."update_account_with_balance_adjustment"("p_ledger_id" "uuid", "p_account_id" "uuid", "p_name" "text", "p_type" "text", "p_currency" "text", "p_holder_user_ids" "uuid"[], "p_target_balance" numeric DEFAULT NULL::numeric, "p_adjustment_note" "text" DEFAULT NULL::"text", "p_placeholder_id" "uuid" DEFAULT NULL::"uuid", "p_website_url" "text" DEFAULT NULL::"text", "p_icon_url" "text" DEFAULT NULL::"text") RETURNS "uuid"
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

commit;
