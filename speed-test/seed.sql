-- 本地 seed 与 pgTAP 共用的测试辅助函数（只存在于本地库，不进入 migrations）。
-- 普通记录的余额来源是付款明细（#911）；直接写入普通记录明细时统一经这里补齐付款明细，
-- 不在各测试 / seed 中复制插入语句。

begin;

create schema if not exists tests;

-- 普通记录明细不保存账户（#914 结束过渡期后 account_id 为 NULL），直接写入明细的 seed / 测试
-- 在这里登记每条明细由哪个账户付款，再据此重建付款明细。
create table if not exists tests.normal_item_payment_account (
    transaction_item_id uuid primary key,
    account_id uuid not null
);

-- 按登记的付款账户为普通记录重建付款明细：每个账户一行，balance_delta = Σ收入 − Σ支出。
-- 只写数据，不更新账户余额（与直接插入明细的旧写法一致）。
create or replace function tests.sync_normal_transaction_payments(
    p_record_ids uuid[] default null
)
returns void
language sql
set search_path = pg_catalog, pg_temp
as $$
    delete from public.transaction_payment p
    using public.transaction_record tr
    where tr.id = p.transaction_record_id
      and tr.type = 'normal'
      and (p_record_ids is null or tr.id = any(p_record_ids));

    insert into public.transaction_payment (
        ledger_id, transaction_record_id, account_id, amount, balance_delta,
        sort_order, created_by, created_at
    )
    select
        ti.ledger_id,
        ti.transaction_record_id,
        payer.account_id,
        abs(sum(case when c.type = 'income' then ti.amount else -ti.amount end)),
        sum(case when c.type = 'income' then ti.amount else -ti.amount end),
        0,
        tr.created_by,
        tr.created_at
    from public.transaction_item ti
    join tests.normal_item_payment_account payer
      on payer.transaction_item_id = ti.id
    join public.transaction_record tr
      on tr.id = ti.transaction_record_id
     and tr.ledger_id = ti.ledger_id
    join public.category c
      on c.id = ti.category_id
     and c.ledger_id = ti.ledger_id
    where tr.type = 'normal'
      and (p_record_ids is null or tr.id = any(p_record_ids))
    group by ti.ledger_id, ti.transaction_record_id, payer.account_id, tr.created_by, tr.created_at;
$$;

-- 直接写入普通记录明细并补齐付款明细。p_items 的键与 transaction_item 列名相同，
-- account_id 表示这条明细的付款账户（登记到 tests.normal_item_payment_account，明细本身写 NULL）；
-- 省略的 id / sort_order / discount_amount / updated_by / created_at / updated_at 取默认值，
-- balance_delta 忽略（普通记录写 NULL）。已存在的明细 id 跳过，seed 可重复执行。
create or replace function tests.insert_normal_transaction_items(p_items jsonb)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_items jsonb;
begin
    -- 先补齐 id，后面写明细与登记付款账户使用同一个 id。
    select jsonb_agg(
        case
            when item ->> 'id' is null then item || jsonb_build_object('id', gen_random_uuid())
            else item
        end
    )
    into v_items
    from jsonb_array_elements(p_items) item;

    insert into public.transaction_item (
        id, ledger_id, transaction_record_id, category_id, amount,
        discount_amount, balance_delta, note, sort_order, special_status,
        created_by, updated_by, created_at, updated_at
    )
    select
        item.id,
        item.ledger_id,
        item.transaction_record_id,
        item.category_id,
        item.amount,
        coalesce(item.discount_amount, 0),
        null,
        item.note,
        coalesce(item.sort_order, 0),
        item.special_status,
        item.created_by,
        coalesce(item.updated_by, item.created_by),
        coalesce(item.created_at, now()),
        coalesce(item.updated_at, now())
    from jsonb_populate_recordset(null::public.transaction_item, v_items) item
    on conflict (id) do nothing;

    insert into tests.normal_item_payment_account (transaction_item_id, account_id)
    select item.id, item.account_id
    from jsonb_populate_recordset(null::public.transaction_item, v_items) item
    on conflict (transaction_item_id) do update
    set account_id = excluded.account_id;

    perform tests.sync_normal_transaction_payments(array(
        select distinct item.transaction_record_id
        from jsonb_populate_recordset(null::public.transaction_item, v_items) item
    ));
end;
$$;

-- 把普通记录改成由指定账户单独付款（重建付款明细，不更新余额）。
create or replace function tests.set_normal_transaction_payment_account(
    p_transaction_record_id uuid,
    p_account_id uuid
)
returns void
language sql
set search_path = pg_catalog, pg_temp
as $$
    insert into tests.normal_item_payment_account (transaction_item_id, account_id)
    select ti.id, p_account_id
    from public.transaction_item ti
    where ti.transaction_record_id = p_transaction_record_id
    on conflict (transaction_item_id) do update
    set account_id = excluded.account_id;

    select tests.sync_normal_transaction_payments(array[p_transaction_record_id]);
$$;

-- 旧的明细级已关联编辑入口（#574）在 #911 后不再处理账户与余额。测试按原参数调用这里，
-- 经记录级的 update_linked_transaction_edit 提交单条明细与单账户付款明细（交易头沿用现值）。
create or replace function tests.update_linked_transaction_item(
    p_ledger_id uuid,
    p_transaction_record_id uuid,
    p_transaction_item_id uuid,
    p_expected_updated_at timestamptz,
    p_amount numeric,
    p_account_id uuid,
    p_category_id uuid
)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_record public.transaction_record;
begin
    select * into v_record
    from public.transaction_record tr
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id;

    perform public.update_linked_transaction_edit(
        p_ledger_id,
        p_transaction_record_id,
        coalesce(v_record.transaction_at, now()),
        v_record.merchant_id,
        v_record.note,
        jsonb_build_array(jsonb_build_object(
            'transactionItemId', p_transaction_item_id,
            'expectedUpdatedAt', p_expected_updated_at,
            'amount', p_amount,
            'categoryId', p_category_id
        )),
        jsonb_build_array(jsonb_build_object('accountId', p_account_id)),
        null
    );
end;
$$;

-- 记录当前的付款明细（RPC 入参形态），用于只改交易头 / 明细、不改付款账户的调用。
create or replace function tests.current_transaction_payments(p_transaction_record_id uuid)
returns jsonb
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select jsonb_agg(jsonb_build_object('accountId', p.account_id) order by p.sort_order)
    from public.transaction_payment p
    where p.transaction_record_id = p_transaction_record_id;
$$;

-- pgTAP 会切换到 authenticated 后调用上面的辅助函数（RPC 仍按 auth.uid() 鉴权）。
grant usage on schema tests to authenticated;
grant execute on function tests.update_linked_transaction_item(uuid, uuid, uuid, timestamptz, numeric, uuid, uuid) to authenticated;
grant execute on function tests.current_transaction_payments(uuid) to authenticated;

commit;
-- Local development seed data.
-- Loaded automatically by `supabase db reset` via supabase/config.toml.

begin;

-- Fixed IDs keep local seed rows predictable and make related records easy to inspect.
-- Login: local@example.test / password123
insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    phone,
    phone_change,
    phone_change_token,
    email_change_token_current,
    email_change_confirm_status,
    reauthentication_token,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
)
values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000031',
    'authenticated',
    'authenticated',
    'local@example.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    null,
    '',
    '',
    '',
    0,
    '',
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"display_name": "本地开发用户"}'::jsonb,
    false,
    false,
    false,
    now(),
    now()
)
on conflict (id) do update
set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    phone = excluded.phone,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    email_change_token_current = excluded.email_change_token_current,
    email_change_confirm_status = excluded.email_change_confirm_status,
    reauthentication_token = excluded.reauthentication_token,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    is_super_admin = excluded.is_super_admin,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    updated_at = excluded.updated_at;

insert into auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
)
values (
    '00000000-0000-4000-8000-000000000131',
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031',
    jsonb_build_object(
        'sub', '00000000-0000-4000-8000-000000000031',
        'email', 'local@example.test',
        'email_verified', true,
        'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
)
on conflict (provider_id, provider) do update
set
    identity_data = excluded.identity_data,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = excluded.updated_at;

insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    phone,
    phone_change,
    phone_change_token,
    email_change_token_current,
    email_change_confirm_status,
    reauthentication_token,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
)
values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000034',
    'authenticated',
    'authenticated',
    'local2@example.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    null,
    '',
    '',
    '',
    0,
    '',
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"display_name": "本地开发用户2"}'::jsonb,
    false,
    false,
    false,
    now(),
    now()
)
on conflict (id) do update
set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    phone = excluded.phone,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    email_change_token_current = excluded.email_change_token_current,
    email_change_confirm_status = excluded.email_change_confirm_status,
    reauthentication_token = excluded.reauthentication_token,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    is_super_admin = excluded.is_super_admin,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    updated_at = excluded.updated_at;

insert into auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
)
values (
    '00000000-0000-4000-8000-000000000134',
    '00000000-0000-4000-8000-000000000034',
    '00000000-0000-4000-8000-000000000034',
    jsonb_build_object(
        'sub', '00000000-0000-4000-8000-000000000034',
        'email', 'local2@example.test',
        'email_verified', true,
        'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
)
on conflict (provider_id, provider) do update
set
    identity_data = excluded.identity_data,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = excluded.updated_at;

-- app_user rows are created by the auth.users trigger above.
-- These updates normalize local seed profile fields after the trigger runs.
update public.app_user
set
    display_name = '本地开发用户',
    email = 'local@example.test',
    status = 'active',
    created_by = id,
    updated_by = id,
    updated_at = now()
where id = '00000000-0000-4000-8000-000000000031';

update public.app_user
set
    display_name = '本地开发用户2',
    email = 'local2@example.test',
    status = 'active',
    created_by = id,
    updated_by = id,
    updated_at = now()
where id = '00000000-0000-4000-8000-000000000034';

insert into public.ledger (
    id,
    name,
    base_currency,
    owner_user_id,
    transaction_item_special_status_enabled,
    multi_account_payment_enabled,
    created_by,
    updated_by
)
values (
    '00000000-0000-4000-8000-000000000032',
    '家庭账本',
    'JPY',
    '00000000-0000-4000-8000-000000000031',
    true,
    true,
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
)
on conflict (id) do update
set
    name = excluded.name,
    base_currency = excluded.base_currency,
    owner_user_id = excluded.owner_user_id,
    transaction_item_special_status_enabled = excluded.transaction_item_special_status_enabled,
    multi_account_payment_enabled = excluded.multi_account_payment_enabled,
    updated_by = excluded.updated_by,
    updated_at = now();

-- ledger_member.role is immutable by the schema trigger, so conflict updates
-- refresh membership status and timestamps without changing role.
insert into public.ledger_member (
    id,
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
    '00000000-0000-4000-8000-000000000033',
    '00000000-0000-4000-8000-000000000032',
    '00000000-0000-4000-8000-000000000031',
    'owner',
    'active',
    '00000000-0000-4000-8000-000000000031',
    now(),
    now(),
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
)
on conflict (id) do update
set
    status = excluded.status,
    invited_by = excluded.invited_by,
    invited_at = excluded.invited_at,
    joined_at = excluded.joined_at,
    removed_by = null,
    removed_at = null,
    updated_by = excluded.updated_by,
    updated_at = now();

insert into public.ledger_member (
    id,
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
    '00000000-0000-4000-8000-000000000035',
    '00000000-0000-4000-8000-000000000032',
    '00000000-0000-4000-8000-000000000034',
    'member',
    'active',
    '00000000-0000-4000-8000-000000000031',
    now(),
    now(),
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
)
on conflict (id) do update
set
    status = excluded.status,
    invited_by = excluded.invited_by,
    invited_at = excluded.invited_at,
    joined_at = excluded.joined_at,
    removed_by = null,
    removed_at = null,
    updated_by = excluded.updated_by,
    updated_at = now();

-- Account upserts also refresh current_balance so local seed balance changes are visible
-- when this file is re-run without a full database reset.
select set_config('app.allow_account_balance_update', 'true', true);

insert into public.account (
    id,
    ledger_id,
    name,
    type,
    currency,
    initial_balance,
    sort_order,
    created_by,
    updated_by
)
values
    (
        '00000000-0000-4000-8000-000000000041',
        '00000000-0000-4000-8000-000000000032',
        '💴 日元现金',
        'cash',
        'JPY',
        48000,
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000042',
        '00000000-0000-4000-8000-000000000032',
        '💴 泰铢现金',
        'cash',
        'THB',
        3200,
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000043',
        '00000000-0000-4000-8000-000000000032',
        '📘 Debit',
        'bank',
        'JPY',
        285000,
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000044',
        '00000000-0000-4000-8000-000000000032',
        '📕 Debit',
        'bank',
        'JPY',
        146000,
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000045',
        '00000000-0000-4000-8000-000000000032',
        '🚙 ICOCA',
        'e_money',
        'JPY',
        6400,
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000046',
        '00000000-0000-4000-8000-000000000032',
        '🚗 ICOCA',
        'e_money',
        'JPY',
        2100,
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000047',
        '00000000-0000-4000-8000-000000000032',
        '📗 Amazon',
        'credit_card',
        'JPY',
        -58200,
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000048',
        '00000000-0000-4000-8000-000000000032',
        '📘 Credit',
        'credit_card',
        'JPY',
        -126000,
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000049',
        '00000000-0000-4000-8000-000000000032',
        '📕 Credit',
        'credit_card',
        'JPY',
        -74300,
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000050',
        '00000000-0000-4000-8000-000000000032',
        '📒 JCB',
        'credit_card',
        'JPY',
        -31800,
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000051',
        '00000000-0000-4000-8000-000000000032',
        '📙 Rakuten',
        'credit_card',
        'JPY',
        -96500,
        110,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000000052',
        '00000000-0000-4000-8000-000000000032',
        '🎁 Amazon 礼品卡',
        'other',
        'JPY',
        5000,
        120,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    )
on conflict (id) do update
set
    name = excluded.name,
    type = excluded.type,
    currency = excluded.currency,
    initial_balance = excluded.initial_balance,
    current_balance = excluded.initial_balance,
    sort_order = excluded.sort_order,
    updated_by = excluded.updated_by,
    updated_at = now();

-- 初始余额记录复用创建账户的内部写入逻辑，重复执行 seed 时不重复生成。
select public.record_account_initial_balance(a.id)
from public.account a
where a.ledger_id = '00000000-0000-4000-8000-000000000032'
  and a.initial_balance <> 0
  and not exists (
      select 1 from public.transaction_item ti
      join public.transaction_record tr on tr.id = ti.transaction_record_id
      where ti.account_id = a.id and tr.type = 'balance_adjustment'
        and tr.note = '初始余额'
  );

insert into public.merchant (
    id,
    ledger_id,
    name,
    website_url,
    note,
    sort_order,
    created_by,
    updated_by
)
values
    (
        '00000000-0000-4000-8000-000000001001',
        '00000000-0000-4000-8000-000000000032',
        '業務スーパー',
        'https://www.gyomusuper.jp/',
        null,
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001002',
        '00000000-0000-4000-8000-000000000032',
        '肉のハナマサ',
        'https://www.hanamasa.co.jp/',
        null,
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001003',
        '00000000-0000-4000-8000-000000000032',
        '天满市场',
        'https://www.tenmaichiba.com/',
        null,
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001004',
        '00000000-0000-4000-8000-000000000032',
        'コノミヤ',
        'https://www.konomiya.jp/',
        null,
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001005',
        '00000000-0000-4000-8000-000000000032',
        'KOHYO超市',
        'https://www.kohyo.co.jp/',
        null,
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001006',
        '00000000-0000-4000-8000-000000000032',
        'A-PRICE超市',
        'https://a-price.jp/',
        null,
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001007',
        '00000000-0000-4000-8000-000000000032',
        'LIFE',
        'https://www.lifecorp.jp/',
        null,
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001008',
        '00000000-0000-4000-8000-000000000032',
        'Amazon',
        'https://www.amazon.co.jp/',
        null,
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001009',
        '00000000-0000-4000-8000-000000000032',
        'Rakuten',
        'https://www.rakuten.co.jp/',
        null,
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001010',
        '00000000-0000-4000-8000-000000000032',
        '日本铁路',
        'https://www.jr.co.jp/',
        null,
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001011',
        '00000000-0000-4000-8000-000000000032',
        '三菱UFJ',
        'https://www.bk.mufg.jp/',
        null,
        110,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001012',
        '00000000-0000-4000-8000-000000000032',
        '罗森',
        'https://www.lawson.co.jp/',
        null,
        120,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001013',
        '00000000-0000-4000-8000-000000000032',
        'FamilyMart',
        'https://www.family.co.jp/',
        null,
        130,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001014',
        '00000000-0000-4000-8000-000000000032',
        '711',
        'https://www.sej.co.jp/',
        null,
        140,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001015',
        '00000000-0000-4000-8000-000000000032',
        'DAILY',
        'https://www.daily-yamazaki.jp/',
        null,
        150,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001016',
        '00000000-0000-4000-8000-000000000032',
        '小松制造厂便利店',
        'https://www.komatsu.jp/ja/',
        null,
        160,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001017',
        '00000000-0000-4000-8000-000000000032',
        '中华物产店',
        null,
        null,
        170,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001018',
        '00000000-0000-4000-8000-000000000032',
        'UR团地',
        'https://www.ur-net.go.jp/',
        null,
        180,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001019',
        '00000000-0000-4000-8000-000000000032',
        '机场',
        'https://www.kansai-airports.co.jp/',
        null,
        190,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001020',
        '00000000-0000-4000-8000-000000000032',
        '大阪ガス',
        'https://www.osakagas.co.jp/',
        null,
        200,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001021',
        '00000000-0000-4000-8000-000000000032',
        '株式会社共逹',
        null,
        null,
        210,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001022',
        '00000000-0000-4000-8000-000000000032',
        'Eliss umeda',
        'https://eliss-umeda.com/',
        null,
        220,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001023',
        '00000000-0000-4000-8000-000000000032',
        '任天堂',
        'https://www.nintendo.com/jp/',
        null,
        230,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001024',
        '00000000-0000-4000-8000-000000000032',
        '堂吉诃德',
        'https://www.donki.com/',
        null,
        240,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001025',
        '00000000-0000-4000-8000-000000000032',
        '麦当劳',
        'https://www.mcdonalds.co.jp/',
        null,
        250,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001026',
        '00000000-0000-4000-8000-000000000032',
        'UBER',
        'https://www.uber.com/jp/ja/',
        null,
        260,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001027',
        '00000000-0000-4000-8000-000000000032',
        'THE NORTH FACE',
        'https://www.goldwin.co.jp/tnf/',
        null,
        270,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001028',
        '00000000-0000-4000-8000-000000000032',
        '伊藤久右卫门-宇治抹茶',
        'https://www.itohkyuemon.co.jp/',
        null,
        280,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001029',
        '00000000-0000-4000-8000-000000000032',
        '优衣库',
        'https://www.uniqlo.com/jp/ja/',
        null,
        290,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001030',
        '00000000-0000-4000-8000-000000000032',
        'WORKMAN',
        'https://www.workman.co.jp/',
        null,
        300,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001031',
        '00000000-0000-4000-8000-000000000032',
        '各种小商铺',
        null,
        null,
        310,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001032',
        '00000000-0000-4000-8000-000000000032',
        '自动贩卖机',
        null,
        null,
        320,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001033',
        '00000000-0000-4000-8000-000000000032',
        'CHATGPT',
        'https://chatgpt.com/',
        null,
        330,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001034',
        '00000000-0000-4000-8000-000000000032',
        '苹果',
        'https://www.apple.com/jp/',
        null,
        340,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001035',
        '00000000-0000-4000-8000-000000000032',
        '邮局',
        'https://www.post.japanpost.jp/',
        null,
        350,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001036',
        '00000000-0000-4000-8000-000000000032',
        '松本清',
        'https://www.matsukiyococokara-online.com/',
        null,
        360,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001037',
        '00000000-0000-4000-8000-000000000032',
        '友都巴喜',
        'https://www.yodobashi.com/',
        null,
        370,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001038',
        '00000000-0000-4000-8000-000000000032',
        '环球影城',
        'https://www.usj.co.jp/web/ja/jp',
        null,
        380,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001039',
        '00000000-0000-4000-8000-000000000032',
        'Can★Do',
        'https://www.cando-web.co.jp/',
        null,
        390,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001040',
        '00000000-0000-4000-8000-000000000032',
        'HOMECENTER',
        null,
        null,
        400,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001041',
        '00000000-0000-4000-8000-000000000032',
        '爱电王',
        'https://www.edion.com/',
        null,
        410,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001042',
        '00000000-0000-4000-8000-000000000032',
        'BIKE SHARE',
        'https://docomo-cycle.jp/',
        null,
        420,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001043',
        '00000000-0000-4000-8000-000000000032',
        '自行车てるてる',
        'https://www.teruteru.co.jp/',
        null,
        430,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001044',
        '00000000-0000-4000-8000-000000000032',
        '大阪出入境管理局',
        'https://www.moj.go.jp/isa/about/region/osaka/',
        null,
        440,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001045',
        '00000000-0000-4000-8000-000000000032',
        '大阪市政府',
        'https://www.city.osaka.lg.jp/',
        null,
        450,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001046',
        '00000000-0000-4000-8000-000000000032',
        'JAF自动车联盟',
        'https://jaf.or.jp/',
        null,
        460,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001047',
        '00000000-0000-4000-8000-000000000032',
        '日本政府（保险）',
        'https://www.nenkin.go.jp/',
        null,
        470,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001048',
        '00000000-0000-4000-8000-000000000032',
        'Tackle Berry（二手渔具）',
        'https://www.tackleberry.co.jp/',
        null,
        480,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001049',
        '00000000-0000-4000-8000-000000000032',
        '不二家',
        'https://www.fujiya-peko.co.jp/',
        null,
        490,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001050',
        '00000000-0000-4000-8000-000000000032',
        'SoftBank',
        'https://www.softbank.jp/',
        null,
        500,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001051',
        '00000000-0000-4000-8000-000000000032',
        '三井住友',
        'https://www.smbc.co.jp/',
        null,
        510,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001052',
        '00000000-0000-4000-8000-000000000032',
        '圣巴拿巴医院',
        'https://www.barnaba.or.jp/',
        null,
        520,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001053',
        '00000000-0000-4000-8000-000000000032',
        'BIJOUPIKO',
        'https://bijoupiko.com/',
        null,
        530,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001054',
        '00000000-0000-4000-8000-000000000032',
        '株式会社アジティス',
        null,
        null,
        540,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000001055',
        '00000000-0000-4000-8000-000000000032',
        '吉野家',
        'https://www.yoshinoya.com/',
        null,
        550,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    )
on conflict (id) do nothing;

insert into public.merchant_alias (
    id,
    merchant_id,
    alias,
    locale,
    sort_order,
    created_by,
    updated_by
)
values
    (
        '00000000-0000-4000-8000-000000003001',
        '00000000-0000-4000-8000-000000001001',
        '业务超市',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003002',
        '00000000-0000-4000-8000-000000001001',
        'Gyomu Super',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003003',
        '00000000-0000-4000-8000-000000001002',
        '牛头店',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003004',
        '00000000-0000-4000-8000-000000001002',
        '肉之花正',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003005',
        '00000000-0000-4000-8000-000000001003',
        '天満市场',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003006',
        '00000000-0000-4000-8000-000000001003',
        'Tenma Market',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003007',
        '00000000-0000-4000-8000-000000001004',
        'Konomiya',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003008',
        '00000000-0000-4000-8000-000000001004',
        '近江屋超市',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003009',
        '00000000-0000-4000-8000-000000001005',
        '光洋超市',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003010',
        '00000000-0000-4000-8000-000000001005',
        'KOHYO',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003011',
        '00000000-0000-4000-8000-000000001006',
        'A-PRICE',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003012',
        '00000000-0000-4000-8000-000000001006',
        '批发超市',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003013',
        '00000000-0000-4000-8000-000000001007',
        'ライフ',
        'ja',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003014',
        '00000000-0000-4000-8000-000000001007',
        '来福',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003015',
        '00000000-0000-4000-8000-000000001008',
        '亚马逊',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003016',
        '00000000-0000-4000-8000-000000001008',
        'アマゾン',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003017',
        '00000000-0000-4000-8000-000000001009',
        '乐天',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003018',
        '00000000-0000-4000-8000-000000001009',
        '楽天',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003019',
        '00000000-0000-4000-8000-000000001010',
        'JR',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003020',
        '00000000-0000-4000-8000-000000001010',
        '日本鉄道',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003021',
        '00000000-0000-4000-8000-000000001011',
        'MUFG',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003022',
        '00000000-0000-4000-8000-000000001011',
        '三菱银行',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003023',
        '00000000-0000-4000-8000-000000001012',
        'Lawson',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003024',
        '00000000-0000-4000-8000-000000001012',
        'ローソン',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003025',
        '00000000-0000-4000-8000-000000001013',
        '全家',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003026',
        '00000000-0000-4000-8000-000000001013',
        'ファミマ',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003027',
        '00000000-0000-4000-8000-000000001014',
        '7-Eleven',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003028',
        '00000000-0000-4000-8000-000000001014',
        'セブン',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003029',
        '00000000-0000-4000-8000-000000001015',
        'Daily Yamazaki',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003030',
        '00000000-0000-4000-8000-000000001015',
        'デイリー',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003031',
        '00000000-0000-4000-8000-000000001016',
        '小松便利店',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003032',
        '00000000-0000-4000-8000-000000001016',
        'Komatsu Shop',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003033',
        '00000000-0000-4000-8000-000000001017',
        '中华超市',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003034',
        '00000000-0000-4000-8000-000000001017',
        '中国物产店',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003035',
        '00000000-0000-4000-8000-000000001018',
        'UR住宅',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003036',
        '00000000-0000-4000-8000-000000001018',
        'UR賃貸',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003037',
        '00000000-0000-4000-8000-000000001019',
        '空港',
        'ja',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003038',
        '00000000-0000-4000-8000-000000001019',
        'Airport',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003039',
        '00000000-0000-4000-8000-000000001020',
        '大阪煤气',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003040',
        '00000000-0000-4000-8000-000000001020',
        'Osaka Gas',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003041',
        '00000000-0000-4000-8000-000000001021',
        '共逹',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003042',
        '00000000-0000-4000-8000-000000001021',
        '公司收入',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003043',
        '00000000-0000-4000-8000-000000001022',
        '梅田美容',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003044',
        '00000000-0000-4000-8000-000000001022',
        'Eliss梅田',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003045',
        '00000000-0000-4000-8000-000000001023',
        'Nintendo',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003046',
        '00000000-0000-4000-8000-000000001023',
        'ニンテンドー',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003047',
        '00000000-0000-4000-8000-000000001024',
        'Don Quijote',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003048',
        '00000000-0000-4000-8000-000000001024',
        'ドンキ',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003049',
        '00000000-0000-4000-8000-000000001025',
        'McDonald''s',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003050',
        '00000000-0000-4000-8000-000000001025',
        'マクドナルド',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003051',
        '00000000-0000-4000-8000-000000001026',
        'Uber Eats',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003052',
        '00000000-0000-4000-8000-000000001026',
        '优步',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003053',
        '00000000-0000-4000-8000-000000001027',
        '北面',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003054',
        '00000000-0000-4000-8000-000000001027',
        'TNF',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003055',
        '00000000-0000-4000-8000-000000001028',
        '伊藤久右卫门',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003056',
        '00000000-0000-4000-8000-000000001028',
        '宇治抹茶',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003057',
        '00000000-0000-4000-8000-000000001029',
        'UNIQLO',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003058',
        '00000000-0000-4000-8000-000000001029',
        'ユニクロ',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003059',
        '00000000-0000-4000-8000-000000001030',
        '工作人',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003060',
        '00000000-0000-4000-8000-000000001030',
        'ワークマン',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003061',
        '00000000-0000-4000-8000-000000001031',
        '小商铺',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003062',
        '00000000-0000-4000-8000-000000001031',
        '杂货店',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003063',
        '00000000-0000-4000-8000-000000001032',
        '自贩机',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003064',
        '00000000-0000-4000-8000-000000001032',
        'Vending Machine',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003065',
        '00000000-0000-4000-8000-000000001033',
        'ChatGPT',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003066',
        '00000000-0000-4000-8000-000000001033',
        'OpenAI',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003067',
        '00000000-0000-4000-8000-000000001034',
        'Apple',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003068',
        '00000000-0000-4000-8000-000000001034',
        'アップル',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003069',
        '00000000-0000-4000-8000-000000001035',
        '日本邮便',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003070',
        '00000000-0000-4000-8000-000000001035',
        '郵便局',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003071',
        '00000000-0000-4000-8000-000000001036',
        'Matsukiyo',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003072',
        '00000000-0000-4000-8000-000000001036',
        'マツキヨ',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003073',
        '00000000-0000-4000-8000-000000001037',
        'Yodobashi',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003074',
        '00000000-0000-4000-8000-000000001037',
        'ヨドバシ',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003075',
        '00000000-0000-4000-8000-000000001038',
        'USJ',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003076',
        '00000000-0000-4000-8000-000000001038',
        'Universal Studios Japan',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003077',
        '00000000-0000-4000-8000-000000001039',
        'CanDo',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003078',
        '00000000-0000-4000-8000-000000001039',
        '百元店',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003079',
        '00000000-0000-4000-8000-000000001040',
        'Home Center',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003080',
        '00000000-0000-4000-8000-000000001040',
        'ホームセンター',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003081',
        '00000000-0000-4000-8000-000000001041',
        'Edion',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003082',
        '00000000-0000-4000-8000-000000001041',
        'エディオン',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003083',
        '00000000-0000-4000-8000-000000001042',
        '共享单车',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003084',
        '00000000-0000-4000-8000-000000001042',
        'Bike Share',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003085',
        '00000000-0000-4000-8000-000000001043',
        '自行车Teruteru',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003086',
        '00000000-0000-4000-8000-000000001043',
        'てるてる',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003087',
        '00000000-0000-4000-8000-000000001044',
        '入管',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003088',
        '00000000-0000-4000-8000-000000001044',
        '大阪入管',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003089',
        '00000000-0000-4000-8000-000000001045',
        '大阪市役所',
        'ja',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003090',
        '00000000-0000-4000-8000-000000001045',
        '市政府',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003091',
        '00000000-0000-4000-8000-000000001046',
        'JAF',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003092',
        '00000000-0000-4000-8000-000000001046',
        '日本自动车联盟',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003093',
        '00000000-0000-4000-8000-000000001047',
        '日本保险',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003094',
        '00000000-0000-4000-8000-000000001047',
        '政府保险',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003095',
        '00000000-0000-4000-8000-000000001048',
        'Tackle Berry',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003096',
        '00000000-0000-4000-8000-000000001048',
        '二手渔具',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003097',
        '00000000-0000-4000-8000-000000001049',
        'Fujiya',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003098',
        '00000000-0000-4000-8000-000000001049',
        'ペコちゃん',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003099',
        '00000000-0000-4000-8000-000000001050',
        '软银',
        'zh-Hans',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003100',
        '00000000-0000-4000-8000-000000001050',
        'ソフトバンク',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003101',
        '00000000-0000-4000-8000-000000001051',
        'SMBC',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003102',
        '00000000-0000-4000-8000-000000001051',
        '三井住友银行',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003103',
        '00000000-0000-4000-8000-000000001052',
        'St. Barnabas',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003104',
        '00000000-0000-4000-8000-000000001052',
        '圣巴拿巴',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003105',
        '00000000-0000-4000-8000-000000001053',
        'Bijou Piko',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003106',
        '00000000-0000-4000-8000-000000001053',
        '珠宝店',
        'zh-Hans',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003107',
        '00000000-0000-4000-8000-000000001054',
        'アジティス',
        'ja',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003108',
        '00000000-0000-4000-8000-000000001054',
        'Agitis',
        'en',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003109',
        '00000000-0000-4000-8000-000000001055',
        'Yoshinoya',
        'en',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000003110',
        '00000000-0000-4000-8000-000000001055',
        'よしのや',
        'ja',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    )
on conflict (id) do update
set
    alias = excluded.alias,
    locale = excluded.locale,
    sort_order = excluded.sort_order,
    updated_by = excluded.updated_by,
    updated_at = now();

insert into public.category (
    id,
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
values
    (
        '00000000-0000-4000-8000-000000005001',
        '00000000-0000-4000-8000-000000000032',
        null,
        'income',
        '工资收入',
        'income',
        '#D1FAE5',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005002',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '工资',
        'cash',
        '#D1FAE5',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005003',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '奖金',
        'gift',
        '#D1FAE5',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005004',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '职务手当',
        'work',
        '#D1FAE5',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005006',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '资格手当',
        'bonus',
        '#D1FAE5',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005007',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '住房手当',
        'home',
        '#D1FAE5',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005009',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005001',
        'income',
        '结婚手当',
        'wedding',
        '#D1FAE5',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005010',
        '00000000-0000-4000-8000-000000000032',
        null,
        'income',
        '其他收入',
        'expense',
        '#DBEAFE',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005011',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '理财收益',
        'investment',
        '#DBEAFE',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005012',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '活动返现',
        'work',
        '#DBEAFE',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005014',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '其他收入',
        'income',
        '#DBEAFE',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005015',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '退押金',
        'deposit',
        '#DBEAFE',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005016',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '現金還元',
        'cash',
        '#DBEAFE',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005017',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '利息スーパーフウツ',
        'bank',
        '#DBEAFE',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005018',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        'デビットキャンペン',
        'gift',
        '#DBEAFE',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005019',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005010',
        'income',
        '退税',
        'tax',
        '#DBEAFE',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005020',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '饮食',
        'dining',
        '#FEE2E2',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005021',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '做饭食材/调料',
        'groceries',
        '#FEE2E2',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005022',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '便当',
        'bento',
        '#FEE2E2',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005023',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '外食',
        'noodles',
        '#FEE2E2',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005024',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '水果',
        'fruit',
        '#FEE2E2',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005025',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '零食',
        'snack',
        '#FEE2E2',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005026',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '饮料',
        'juice',
        '#FEE2E2',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005027',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005020',
        'expense',
        '外卖',
        'delivery',
        '#FEE2E2',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005028',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '住房',
        'home',
        '#FEF3C7',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005029',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '房租',
        'home',
        '#FEF3C7',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005030',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '物业费',
        'apartment',
        '#FEF3C7',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005031',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '水',
        'water',
        '#FEF3C7',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005032',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '电',
        'electricity',
        '#FEF3C7',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005033',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '煤气',
        'gas-fire',
        '#FEF3C7',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005034',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '日常用品',
        'toiletries',
        '#FEF3C7',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005035',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '家具',
        'furniture',
        '#FEF3C7',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005036',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '家电',
        'appliance',
        '#FEF3C7',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005037',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '人工费',
        'home-repair',
        '#FEF3C7',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005038',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005028',
        'expense',
        '宿舍费',
        'dormitory',
        '#FEF3C7',
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005039',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '出行',
        'train',
        '#A5F3FC',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005040',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        'JR地铁公交',
        'train',
        '#A5F3FC',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005041',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '高铁大巴新干线',
        'bullet-train',
        '#A5F3FC',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005042',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '飞机票',
        'airplane',
        '#A5F3FC',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005043',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '船票',
        'ship',
        '#A5F3FC',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005044',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '打车',
        'taxi',
        '#A5F3FC',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005045',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '租车',
        'car',
        '#A5F3FC',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005046',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '油费',
        'gas',
        '#A5F3FC',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005047',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '过路费',
        'road',
        '#A5F3FC',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005048',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '停车费',
        'parking',
        '#A5F3FC',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005049',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '保养',
        'car-maintenance',
        '#A5F3FC',
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005050',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '共享单车',
        'bicycle',
        '#A5F3FC',
        110,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005051',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005039',
        'expense',
        '自行车用品',
        'repair-tools',
        '#A5F3FC',
        120,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005052',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '穿衣',
        'dress',
        '#E9D5FF',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005053',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '上衣',
        'shirt',
        '#E9D5FF',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005054',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '下裤',
        'pants',
        '#E9D5FF',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005055',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '鞋子',
        'shoes',
        '#E9D5FF',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005056',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '内衣裤',
        'underwear',
        '#E9D5FF',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005057',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '饰品',
        'jewelry',
        '#E9D5FF',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005058',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '美容美发',
        'hair-salon',
        '#E9D5FF',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005059',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '化妆品',
        'cosmetics',
        '#E9D5FF',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005060',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005052',
        'expense',
        '护肤品',
        'toiletries',
        '#E9D5FF',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005061',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '玩耍',
        'game',
        '#FCE7F3',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005062',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '游戏',
        'game',
        '#FCE7F3',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005063',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '纪念品',
        'gift',
        '#FCE7F3',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005064',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '钓鱼',
        'fishing',
        '#FCE7F3',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005065',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '门票',
        'ticket',
        '#FCE7F3',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005066',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        'KTV',
        'karaoke',
        '#FCE7F3',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005067',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '旅行服务费',
        'travel',
        '#FCE7F3',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005068',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '酒店费',
        'hotel',
        '#FCE7F3',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005069',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '结婚',
        'wedding',
        '#FCE7F3',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005070',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005061',
        'expense',
        '换汇手续费',
        'exchange',
        '#FCE7F3',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005071',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '医疗',
        'medicine',
        '#FED7AA',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005072',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005071',
        'expense',
        '药费',
        'medicine',
        '#FED7AA',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005073',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005071',
        'expense',
        '检查费',
        'hospital',
        '#FED7AA',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005074',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005071',
        'expense',
        '治疗费',
        'treatment',
        '#FED7AA',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005075',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005071',
        'expense',
        '保健品',
        'wellness',
        '#FED7AA',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005076',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '教育',
        'books',
        '#BFDBFE',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005077',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005076',
        'expense',
        '网课',
        'online-course',
        '#BFDBFE',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005078',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005076',
        'expense',
        '资料费',
        'reading',
        '#BFDBFE',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005079',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005076',
        'expense',
        '打印费',
        'printing',
        '#BFDBFE',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005080',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005076',
        'expense',
        '学费报名费',
        'education',
        '#BFDBFE',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005081',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '通讯',
        'electronics',
        '#DDD6FE',
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005082',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005081',
        'expense',
        'APP订阅费',
        'subscription',
        '#DDD6FE',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005083',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005081',
        'expense',
        '话费',
        'phone',
        '#DDD6FE',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005084',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005081',
        'expense',
        '网费',
        'internet',
        '#DDD6FE',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005085',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005081',
        'expense',
        '快递费',
        'parcel',
        '#DDD6FE',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005086',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005081',
        'expense',
        '电子数码',
        'electronics',
        '#DDD6FE',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005087',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '人情',
        'social-gift',
        '#BBF7D0',
        110,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005088',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005087',
        'expense',
        '份子钱',
        'gift',
        '#BBF7D0',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005089',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005087',
        'expense',
        '特产',
        'souvenir',
        '#BBF7D0',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005090',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005087',
        'expense',
        '小费',
        'coin',
        '#BBF7D0',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005091',
        '00000000-0000-4000-8000-000000000032',
        null,
        'expense',
        '金融',
        'cash',
        '#FDE68A',
        120,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005092',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '厚生年金',
        'cash',
        '#FDE68A',
        10,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005093',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '国民年金',
        'cash',
        '#FDE68A',
        20,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005094',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '健康保险',
        'hospital',
        '#FDE68A',
        30,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005095',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '雇佣保险',
        'insurance',
        '#FDE68A',
        40,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005096',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '个人所得税',
        'tax',
        '#FDE68A',
        50,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005097',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '子育支援金',
        'baby',
        '#FDE68A',
        60,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005098',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '自行车保险',
        'bicycle',
        '#FDE68A',
        70,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005099',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '罚款',
        'fine',
        '#FDE68A',
        80,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005100',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '故乡纳税',
        'furusato-tax',
        '#FDE68A',
        90,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    ),
    (
        '00000000-0000-4000-8000-000000005101',
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000005091',
        'expense',
        '办事手续费',
        'bank',
        '#FDE68A',
        100,
        '00000000-0000-4000-8000-000000000031',
        '00000000-0000-4000-8000-000000000031'
    )
on conflict (id) do nothing;

-- 新版核销使用固定系统分类；seed 的账本通过直接插入建立，需单独初始化。
select public.initialize_ledger_system_categories(
    '00000000-0000-4000-8000-000000000032',
    '00000000-0000-4000-8000-000000000031'
);

-- ============================================================
-- Transaction records & items
-- 一笔 transaction_record 对应一家商家，可含多条 transaction_item
-- 每条 item 代表该商家内不同品类的消费
-- ============================================================

insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, note, created_by, updated_by
) values
    -- 業務スーパー 2026-06-05
    ('00000000-0000-4000-8000-000000009001','00000000-0000-4000-8000-000000000032','normal','active','2026-06-05 10:30:00+00','00000000-0000-4000-8000-000000001001',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 業務スーパー 2026-06-02
    ('00000000-0000-4000-8000-000000009002','00000000-0000-4000-8000-000000000032','normal','active','2026-06-02 11:15:00+00','00000000-0000-4000-8000-000000001001',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 業務スーパー 2026-05-28
    ('00000000-0000-4000-8000-000000009003','00000000-0000-4000-8000-000000000032','normal','active','2026-05-28 10:45:00+00','00000000-0000-4000-8000-000000001001',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 肉のハナマサ 2026-06-04
    ('00000000-0000-4000-8000-000000009004','00000000-0000-4000-8000-000000000032','normal','active','2026-06-04 09:20:00+00','00000000-0000-4000-8000-000000001002',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 肉のハナマサ 2026-05-25
    ('00000000-0000-4000-8000-000000009005','00000000-0000-4000-8000-000000000032','normal','active','2026-05-25 08:50:00+00','00000000-0000-4000-8000-000000001002',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- コノミヤ 2026-06-03
    ('00000000-0000-4000-8000-000000009006','00000000-0000-4000-8000-000000000032','normal','active','2026-06-03 12:00:00+00','00000000-0000-4000-8000-000000001004',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- コノミヤ 2026-05-31
    ('00000000-0000-4000-8000-000000009007','00000000-0000-4000-8000-000000000032','normal','active','2026-05-31 11:30:00+00','00000000-0000-4000-8000-000000001004',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 罗森 2026-06-05
    ('00000000-0000-4000-8000-000000009008','00000000-0000-4000-8000-000000000032','normal','active','2026-06-05 03:15:00+00','00000000-0000-4000-8000-000000001012',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 罗森 2026-06-01
    ('00000000-0000-4000-8000-000000009009','00000000-0000-4000-8000-000000000032','normal','active','2026-06-01 01:30:00+00','00000000-0000-4000-8000-000000001012',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- FamilyMart 2026-06-04
    ('00000000-0000-4000-8000-000000009010','00000000-0000-4000-8000-000000000032','normal','active','2026-06-04 04:00:00+00','00000000-0000-4000-8000-000000001013',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 麦当劳 2026-06-03
    ('00000000-0000-4000-8000-000000009011','00000000-0000-4000-8000-000000000032','normal','active','2026-06-03 03:40:00+00','00000000-0000-4000-8000-000000001025',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 麦当劳 2026-05-20
    ('00000000-0000-4000-8000-000000009012','00000000-0000-4000-8000-000000000032','normal','active','2026-05-20 10:20:00+00','00000000-0000-4000-8000-000000001025',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 日本铁路 2026-06-05
    ('00000000-0000-4000-8000-000000009013','00000000-0000-4000-8000-000000000032','normal','active','2026-06-05 00:15:00+00','00000000-0000-4000-8000-000000001010',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 日本铁路 2026-06-02
    ('00000000-0000-4000-8000-000000009014','00000000-0000-4000-8000-000000000032','normal','active','2026-06-02 00:00:00+00','00000000-0000-4000-8000-000000001010',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- Amazon 2026-06-01
    ('00000000-0000-4000-8000-000000009015','00000000-0000-4000-8000-000000000032','normal','active','2026-06-01 05:00:00+00','00000000-0000-4000-8000-000000001008',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 株式会社共逹 给薪 2026-06-25
    ('00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000032','normal','active','2026-06-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年6月工资','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- KOHYO超市 2026-05-30
    ('00000000-0000-4000-8000-000000009017','00000000-0000-4000-8000-000000000032','normal','active','2026-05-30 11:00:00+00','00000000-0000-4000-8000-000000001005',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 711 2026-06-04
    ('00000000-0000-4000-8000-000000009018','00000000-0000-4000-8000-000000000032','normal','active','2026-06-04 13:30:00+00','00000000-0000-4000-8000-000000001014',null,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 堂吉诃德 2026-05-22
    ('00000000-0000-4000-8000-000000009019','00000000-0000-4000-8000-000000000032','normal','active','2026-05-22 07:30:00+00','00000000-0000-4000-8000-000000001024',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 优衣库 2026-05-15
    ('00000000-0000-4000-8000-000000009020','00000000-0000-4000-8000-000000000032','normal','active','2026-05-15 05:00:00+00','00000000-0000-4000-8000-000000001029',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
on conflict (id) do nothing;

select tests.insert_normal_transaction_items(jsonb_agg(to_jsonb(item)))
from (values
    -- 9001 業務スーパー: 食材+饮料+零食+日用品
    ('00000000-0000-4000-8000-000000009101','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009001','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005021',1280,0,null,'猪肉・鸡腿・蔬菜',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009102','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009001','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005026',498,0,null,'麦茶・绿茶',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009103','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009001','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005025',324,0,null,'饼干・薯片',2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009104','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009001','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005034',756,0,null,'洗洁精・保鲜膜',3,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9002 業務スーパー: 食材+水果+零食
    ('00000000-0000-4000-8000-000000009105','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009002','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005021',892,0,null,'豆腐・纳豆・调味料',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009106','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009002','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005024',438,0,null,'苹果・香蕉',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009107','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009002','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005025',267,0,null,'巧克力',2,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9003 業務スーパー 5月: 食材+饮料+零食+日用品
    ('00000000-0000-4000-8000-000000009108','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009003','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005021',1560,0,null,'肉・蔬菜・米',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009109','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009003','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005026',378,0,null,'果汁・运动饮料',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009110','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009003','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005025',445,0,null,'糖果・威化',2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009111','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009003','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005034',689,0,null,'洗发水・沐浴露',3,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9004 肉のハナマサ: 食材+饮料
    ('00000000-0000-4000-8000-000000009112','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009004','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005021',2340,0,null,'牛肉・猪排・鸡翅',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009113','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009004','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005026',216,0,null,'啤酒 2罐',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9005 肉のハナマサ 5月: 食材+水果
    ('00000000-0000-4000-8000-000000009114','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009005','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005021',1890,0,null,'牛五花・猪里脊',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009115','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009005','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005024',360,0,null,'草莓',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9006 コノミヤ: 食材+水果+零食
    ('00000000-0000-4000-8000-000000009116','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009006','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005021',645,0,null,'豆类・面条・调料',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009117','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009006','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005024',328,0,null,'桃子・葡萄',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009118','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009006','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005025',189,0,null,'仙贝',2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9007 コノミヤ 5月: 食材+日用品
    ('00000000-0000-4000-8000-000000009119','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009007','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005021',978,0,null,'鱼・海鲜・豆腐',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009120','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009007','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005034',567,0,null,'厕纸・垃圾袋',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9008 罗森: 便当+饮料
    ('00000000-0000-4000-8000-000000009121','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009008','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005022',498,0,null,'唐扬弁当',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009122','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009008','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005026',158,0,null,'绿茶',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9009 罗森: 零食+饮料+便当
    ('00000000-0000-4000-8000-000000009123','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009009','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005025',324,0,null,'甜品・面包',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009124','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009009','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005026',178,0,null,'咖啡拿铁',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009125','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009009','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005022',398,0,null,'海苔弁当',2,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9010 FamilyMart: 便当+饮料
    ('00000000-0000-4000-8000-000000009126','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009010','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005022',528,0,null,'麻婆豆腐饭',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009127','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009010','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005026',138,0,null,'矿泉水',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9011 麦当劳: 外食+饮料
    ('00000000-0000-4000-8000-000000009128','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009011','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005023',890,0,null,'双层芝士堡套餐',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009129','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009011','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005026',200,0,null,'麦咖啡拿铁',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9012 麦当劳 5月: 外食
    ('00000000-0000-4000-8000-000000009130','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009012','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005023',1240,0,null,'麦乐鸡+汉堡+薯条',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9013 日本铁路: JR
    ('00000000-0000-4000-8000-000000009131','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009013','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',240,0,null,null,0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9014 日本铁路: JR
    ('00000000-0000-4000-8000-000000009132','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009014','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',570,0,null,null,0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9015 Amazon: 电子数码+日用品+零食
    ('00000000-0000-4000-8000-000000009133','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009015','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005086',3800,0,null,'USB充电器',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009134','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009015','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005034',1280,0,null,'洗衣液・收纳盒',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009135','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009015','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005025',890,0,null,'坚果・燕麦',2,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9016 株式会社共逹 给薪: 工资+职务手当+资格手当+通勤手当
    ('00000000-0000-4000-8000-000000009136','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',285000,0,null,null,0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009137','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',18000,0,null,null,1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009138','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009139','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),240,0,null,'报销6月上旬通勤交通费',3,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009271','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),570,0,null,'报销6月下旬通勤交通费',4,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9017 KOHYO超市 5月: 食材+水果+饮料
    ('00000000-0000-4000-8000-000000009140','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009017','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005021',756,0,null,'有机蔬菜・豆腐',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009141','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009017','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005024',548,0,null,'芒果・菠萝',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009142','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009017','00000000-0000-4000-8000-000000000044','00000000-0000-4000-8000-000000005026',298,0,null,'果汁・茶',2,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9018 711: 零食+饮料
    ('00000000-0000-4000-8000-000000009143','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009018','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005025',289,0,null,'冰淇淋・糖',0,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009144','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009018','00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000005026',158,0,null,'茶饮料',1,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 9019 堂吉诃德 5月: 日用品+零食+美容
    ('00000000-0000-4000-8000-000000009145','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009019','00000000-0000-4000-8000-000000000049','00000000-0000-4000-8000-000000005034',1245,0,null,'清洁用品・厨房用品',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009146','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009019','00000000-0000-4000-8000-000000000049','00000000-0000-4000-8000-000000005025',678,0,null,'进口零食',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009147','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009019','00000000-0000-4000-8000-000000000049','00000000-0000-4000-8000-000000005058',845,0,null,'头发护理产品',2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 9020 优衣库 5月: 上衣+下裤+内衣裤
    ('00000000-0000-4000-8000-000000009148','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009020','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005053',2990,0,null,'HEATTECH内衣×3',0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009149','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009020','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005054',3990,0,null,'牛仔裤',1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009150','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009020','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005056',1490,0,null,'运动内裤×3',2,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
) as item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount, balance_delta, note, sort_order, created_by, updated_by
);

-- 连续 7 个月工资、通勤报销、通用报销与 Amazon 退款场景。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, note, created_by, updated_by
) values
    -- 株式会社共逹 2026年1月至5月工资（6月工资复用 9016）
    ('00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000032','normal','active','2026-01-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年1月工资','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000032','normal','active','2026-02-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年2月工资','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000032','normal','active','2026-03-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年3月工资（含奖金）','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000032','normal','active','2026-04-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年4月工资','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000032','normal','active','2026-05-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年5月工资','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 每月通勤交通费：1、3、5月为单笔，2、4、6月为多笔合并报销
    ('00000000-0000-4000-8000-000000009026','00000000-0000-4000-8000-000000000032','normal','active','2026-01-08 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'1月通勤定期券','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009027','00000000-0000-4000-8000-000000000032','normal','active','2026-02-06 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'2月上旬通勤交通费','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009028','00000000-0000-4000-8000-000000000032','normal','active','2026-02-18 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'2月下旬通勤交通费','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009029','00000000-0000-4000-8000-000000000032','normal','active','2026-03-09 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'3月通勤定期券','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009030','00000000-0000-4000-8000-000000000032','normal','active','2026-04-07 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'4月上旬通勤交通费','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009031','00000000-0000-4000-8000-000000000032','normal','active','2026-04-20 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'4月下旬通勤交通费','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009032','00000000-0000-4000-8000-000000000032','normal','active','2026-05-08 00:15:00+00','00000000-0000-4000-8000-000000001010',null,'5月通勤定期券','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 通用报销：两笔支出由同一笔公司报销收入结清，另留一笔待报销
    ('00000000-0000-4000-8000-000000009033','00000000-0000-4000-8000-000000000032','normal','active','2026-07-03 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'居家办公显示器支架','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009034','00000000-0000-4000-8000-000000000032','normal','active','2026-07-04 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'居家办公消耗品','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009035','00000000-0000-4000-8000-000000000032','normal','active','2026-07-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'7月公司费用报销','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009036','00000000-0000-4000-8000-000000000032','normal','active','2026-08-02 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'等待公司报销的键盘','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- Amazon 全额与部分退款
    ('00000000-0000-4000-8000-000000009037','00000000-0000-4000-8000-000000000032','normal','active','2026-07-06 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 鼠标','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009038','00000000-0000-4000-8000-000000000032','normal','active','2026-07-10 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 鼠标全额退款','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009039','00000000-0000-4000-8000-000000000032','normal','active','2026-07-14 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 厨房收纳套装','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009040','00000000-0000-4000-8000-000000000032','normal','active','2026-07-18 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 厨房收纳部分退款','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009041','00000000-0000-4000-8000-000000000032','normal','active','2026-07-21 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 洗衣液','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009042','00000000-0000-4000-8000-000000000032','normal','active','2026-07-24 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 洗衣液全额退款','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 7月工资、跨月差旅报销与多商品退款分摊
    ('00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000032','normal','active','2026-07-25 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'2026年7月工资（含加班费）','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009044','00000000-0000-4000-8000-000000000032','normal','active','2026-08-12 06:00:00+00','00000000-0000-4000-8000-000000001021',null,'大阪出差酒店','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009045','00000000-0000-4000-8000-000000000032','normal','active','2026-08-13 00:30:00+00','00000000-0000-4000-8000-000000001010',null,'大阪出差新干线','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009046','00000000-0000-4000-8000-000000000032','normal','active','2026-09-10 00:00:00+00','00000000-0000-4000-8000-000000001021',null,'8月大阪出差费用报销','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009047','00000000-0000-4000-8000-000000000032','normal','active','2026-08-16 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 桌面照明套装','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009048','00000000-0000-4000-8000-000000000032','normal','active','2026-08-20 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'Amazon 桌面照明套装部分退款','00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034')
on conflict (id) do nothing;

select tests.insert_normal_transaction_items(jsonb_agg(to_jsonb(item)))
from (values
    -- 每月通勤交通支出先记为待报销，再由对应月份的通勤手当结清
    ('00000000-0000-4000-8000-000000009156','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009026','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',8000,0,null,'1月通勤定期券',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009157','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009027','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',3600,0,null,'2月上旬通勤交通费',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009158','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009028','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',4400,0,null,'2月下旬通勤交通费',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009159','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009029','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',8200,0,null,'3月通勤定期券',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009160','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009030','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',4100,0,null,'4月上旬通勤交通费',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009161','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009031','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',4100,0,null,'4月下旬通勤交通费',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009162','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009032','00000000-0000-4000-8000-000000000045','00000000-0000-4000-8000-000000005040',8400,0,null,'5月通勤定期券',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 1月工资：4项收入与5项扣除
    ('00000000-0000-4000-8000-000000009170','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',280000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009171','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',15000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009172','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009173','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),8000,0,null,'报销1月通勤交通费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009174','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',15800,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009175','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009176','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',1900,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009177','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',5200,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009178','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009021','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',700,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 2月工资
    ('00000000-0000-4000-8000-000000009180','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',282000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009181','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',15000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009182','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009183','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),3600,0,null,'报销2月上旬通勤交通费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009272','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),4400,0,null,'报销2月下旬通勤交通费',4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009184','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',15900,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009185','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009186','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',1920,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009187','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',5400,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009188','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009022','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',700,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 3月工资（含奖金）
    ('00000000-0000-4000-8000-000000009190','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',280000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009191','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',15000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009192','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009193','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),8200,0,null,'报销3月通勤交通费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009194','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005003',40000,0,null,'季度奖金',4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009195','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',16000,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009196','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009197','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',2200,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009198','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',9500,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009199','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009023','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',720,0,null,null,9,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 4月工资
    ('00000000-0000-4000-8000-000000009200','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',283000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009201','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',16000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009202','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009203','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),4100,0,null,'报销4月上旬通勤交通费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009273','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),4100,0,null,'报销4月下旬通勤交通费',4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009204','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',16100,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009205','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009206','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',1950,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009207','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',5600,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009208','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009024','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',720,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 5月工资
    ('00000000-0000-4000-8000-000000009210','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',285000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009211','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',16000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009212','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009213','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),8400,0,null,'报销5月通勤交通费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009214','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',16200,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009215','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009216','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',1980,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009217','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',5800,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009218','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009025','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',740,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 6月工资扣除项，收入项复用 9136 至 9139
    ('00000000-0000-4000-8000-000000009220','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',16300,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009221','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009222','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',1900,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009223','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',5600,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009224','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009016','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',740,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 通用报销支出、报销收入与仍待报销支出
    ('00000000-0000-4000-8000-000000009230','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009033','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005086',7800,0,null,'显示器支架',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009231','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009034','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005034',5000,0,null,'办公纸张与墨盒',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009232','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009035','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),7800,0,null,'报销显示器支架',0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009274','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009035','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),5000,0,null,'报销办公耗材',1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009233','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009036','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005086',3200,0,null,'蓝牙键盘',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- Amazon 退款收入与原支出保持同账户、同币种
    ('00000000-0000-4000-8000-000000009240','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009037','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005086',4200,0,null,'无线鼠标',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009241','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009038','00000000-0000-4000-8000-000000000047',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),4200,0,null,'无线鼠标全额退款',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009242','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009039','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005034',6800,0,null,'厨房收纳套装',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009243','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009040','00000000-0000-4000-8000-000000000047',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),2500,0,null,'瑕疵补偿部分退款',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009244','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009041','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005034',1280,0,null,'洗衣液',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009245','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009042','00000000-0000-4000-8000-000000000047',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),1280,0,null,'洗衣液全额退款',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    -- 7月工资：4项收入与5项扣除
    ('00000000-0000-4000-8000-000000009250','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005002',286000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009251','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005004',16000,0,null,null,1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009252','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005006',12000,0,null,null,2,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009253','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005003',18500,0,null,'7月加班费',3,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009254','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005094',16400,0,null,null,4,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009255','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005092',29280,0,null,null,5,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009256','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005095',2100,0,null,null,6,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009257','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005096',6100,0,null,null,7,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009258','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009043','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005097',760,0,null,null,8,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 跨月差旅报销：两笔支出由次月一笔收入结清
    ('00000000-0000-4000-8000-000000009260','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009044','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005068',18000,0,null,'大阪出差两晚住宿',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009261','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009045','00000000-0000-4000-8000-000000000048','00000000-0000-4000-8000-000000005040',6000,0,null,'大阪往返新干线',0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009262','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009046','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),18000,0,null,'报销大阪住宿费',0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009275','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009046','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),6000,0,null,'报销大阪交通费',1,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 同一笔 Amazon 退款拆成两条收入子项，分别关联两个商品
    ('00000000-0000-4000-8000-000000009263','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009047','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005086',6000,0,null,'LED 桌灯',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009264','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009047','00000000-0000-4000-8000-000000000047','00000000-0000-4000-8000-000000005086',2000,0,null,'USB-C 供电线',1,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009265','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009048','00000000-0000-4000-8000-000000000047',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),2250,0,null,'桌灯瑕疵补偿',0,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034'),
    ('00000000-0000-4000-8000-000000009276','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009048','00000000-0000-4000-8000-000000000047',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),750,0,null,'供电线缺件补偿',1,null,'00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000034')
) as item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount, balance_delta, note, sort_order, special_status, created_by, updated_by
);

-- 6月既有两笔日本铁路支出也先进入待报销状态。
update public.transaction_item
set special_status = 'pending_reimbursement',
    updated_by = '00000000-0000-4000-8000-000000000031',
    updated_at = now()
where id in (
    '00000000-0000-4000-8000-000000009131',
    '00000000-0000-4000-8000-000000009132'
);

-- Seed 以迁移角色写入报销关联；应用侧写入仍只允许后续受控 RPC。
select set_config('kuranote.reimbursement_link_flow', 'on', true);
update public.transaction_item
set special_status = 'reimbursed'
where id in (
    '00000000-0000-4000-8000-000000009131',
    '00000000-0000-4000-8000-000000009132',
    '00000000-0000-4000-8000-000000009156',
    '00000000-0000-4000-8000-000000009157',
    '00000000-0000-4000-8000-000000009158',
    '00000000-0000-4000-8000-000000009159',
    '00000000-0000-4000-8000-000000009160',
    '00000000-0000-4000-8000-000000009161',
    '00000000-0000-4000-8000-000000009162',
    '00000000-0000-4000-8000-000000009230',
    '00000000-0000-4000-8000-000000009231',
    '00000000-0000-4000-8000-000000009260',
    '00000000-0000-4000-8000-000000009261'
);
select set_config('kuranote.reimbursement_link_flow', 'off', true);

insert into public.transaction_item_reimbursement_link (
    ledger_id, target_expense_item_id, reimbursement_income_item_id,
    reimbursement_amount, created_by
) values
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009156','00000000-0000-4000-8000-000000009173',8000,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009157','00000000-0000-4000-8000-000000009183',3600,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009158','00000000-0000-4000-8000-000000009272',4400,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009159','00000000-0000-4000-8000-000000009193',8200,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009160','00000000-0000-4000-8000-000000009203',4100,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009161','00000000-0000-4000-8000-000000009273',4100,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009162','00000000-0000-4000-8000-000000009213',8400,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009131','00000000-0000-4000-8000-000000009139',240,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009132','00000000-0000-4000-8000-000000009271',570,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009230','00000000-0000-4000-8000-000000009232',7800,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009231','00000000-0000-4000-8000-000000009274',5000,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009260','00000000-0000-4000-8000-000000009262',18000,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009261','00000000-0000-4000-8000-000000009275',6000,'00000000-0000-4000-8000-000000000031');

select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009241',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009240'),'00000000-0000-4000-8000-000000000034');
select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009243',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009242'),'00000000-0000-4000-8000-000000000034');
select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009245',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009244'),'00000000-0000-4000-8000-000000000034');
select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009265',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009263'),'00000000-0000-4000-8000-000000000034');
select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009276',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009264'),'00000000-0000-4000-8000-000000000034');

-- #574 PR617 复现用例：核销结余（已倒赚）母项，同一条支出同时挂上退款与报销两种关联来源，
-- 累计核销金额超过原始支出，净额转正，special_status 从 pending_reimbursement 依次推进到 reimbursement_surplus。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, note, created_by, updated_by
) values
    ('00000000-0000-4000-8000-000000009280','00000000-0000-4000-8000-000000000032','normal','active','2026-08-19 20:05:00+00','00000000-0000-4000-8000-000000001005',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009281','00000000-0000-4000-8000-000000000032','normal','active','2026-08-19 20:06:00+00','00000000-0000-4000-8000-000000001004',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009282','00000000-0000-4000-8000-000000000032','normal','active','2026-08-19 20:07:00+00','00000000-0000-4000-8000-000000001004',null,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
on conflict (id) do nothing;

-- 账户特意选用 000...043（非账本内按 created_at 排序的首个账户），避免影响
-- transaction_item_special_status_statistics.test.sql 里"只断言首个账户"的统计回归用例。
select tests.insert_normal_transaction_items(jsonb_agg(to_jsonb(item)))
from (values
    -- KOHYO超市 纪念品：原始支出 2000，待报销
    ('00000000-0000-4000-8000-000000009283','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009280','00000000-0000-4000-8000-000000000043','00000000-0000-4000-8000-000000005063',2000,0,null,null,0,'pending_reimbursement','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- コノミヤ 报销收入 2230，超过原始支出的部分即为核销结余
    ('00000000-0000-4000-8000-000000009284','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009281','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement'),2230,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- コノミヤ 退税（退款）收入 2000，账户与目标支出保持一致
    ('00000000-0000-4000-8000-000000009285','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009282','00000000-0000-4000-8000-000000000043',(select id::text from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),2000,0,null,null,0,null,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
) as item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount, balance_delta, note, sort_order, special_status, created_by, updated_by
);

select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009285',jsonb_build_object('refundedItemId','00000000-0000-4000-8000-000000009283'),'00000000-0000-4000-8000-000000000031');
select public.apply_transaction_item_links('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009284',jsonb_build_object('reimbursementItemId','00000000-0000-4000-8000-000000009283'),'00000000-0000-4000-8000-000000000031');

-- #914 多账户记录示例：一条记录由多个账户共同支付，付款金额之和等于支出合计。
-- 明细不保存账户（account_id 为 NULL），账户只写在付款明细上。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, note, created_by, updated_by
) values
    -- 礼品卡 + 信用卡：Amazon 礼品卡余额不足，差额用 Amazon 信用卡补上
    ('00000000-0000-4000-8000-000000009290','00000000-0000-4000-8000-000000000032','normal','active','2026-08-21 05:00:00+00','00000000-0000-4000-8000-000000001008',null,'电子书阅读器','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    -- 我的账户 + 妻子账户：医院 12 万（设计文档的验收示例），用户一的借记卡付 5 万、用户二的借记卡付 7 万
    ('00000000-0000-4000-8000-000000009291','00000000-0000-4000-8000-000000000032','normal','active','2026-08-22 05:00:00+00','00000000-0000-4000-8000-000000001052',null,'治疗费 + 检查费','00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
on conflict (id) do nothing;

insert into public.transaction_item (
    id, ledger_id, transaction_record_id, category_id, amount, sort_order, created_by, updated_by
) values
    ('00000000-0000-4000-8000-000000009292','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009290','00000000-0000-4000-8000-000000005086',3500,0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009293','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009291','00000000-0000-4000-8000-000000005074',40000,0,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000009294','00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009291','00000000-0000-4000-8000-000000005073',80000,1,'00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000031')
on conflict (id) do nothing;

insert into public.transaction_payment (
    ledger_id, transaction_record_id, account_id, amount, balance_delta, sort_order, created_by
) values
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009290','00000000-0000-4000-8000-000000000052',2000,-2000,0,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009290','00000000-0000-4000-8000-000000000047',1500,-1500,1,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009291','00000000-0000-4000-8000-000000000043',50000,-50000,0,'00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000009291','00000000-0000-4000-8000-000000000044',70000,-70000,1,'00000000-0000-4000-8000-000000000031')
on conflict (transaction_record_id, account_id) do nothing;


-- #1139 本地/测试固定 ECB 汇率，包含 11/21～11/22 周末无公布的缺口。
insert into public.exchange_rate(rate_date,currency,rate_per_eur,source) values
  ('2026-11-19','CNY',8.12000000,'ecb'),
  ('2026-11-19','JPY',181.20000000,'ecb'),
  ('2026-11-19','USD',1.17000000,'ecb'),
  ('2026-11-19','GBP',0.88000000,'ecb'),
  ('2026-11-19','KRW',1700.00000000,'ecb'),
  ('2026-11-19','THB',38.20000000,'ecb'),
  ('2026-11-20','CNY',8.13000000,'ecb'),
  ('2026-11-20','JPY',181.50000000,'ecb'),
  ('2026-11-20','USD',1.18000000,'ecb'),
  ('2026-11-20','GBP',0.88500000,'ecb'),
  ('2026-11-20','KRW',1705.00000000,'ecb'),
  ('2026-11-20','THB',38.30000000,'ecb')
on conflict (rate_date,currency) do nothing;

commit;
-- Additional local app user for ownership tests.
-- This user is intentionally not added to the household ledger.
-- Login: local3@example.test / password123

begin;

insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    phone,
    phone_change,
    phone_change_token,
    email_change_token_current,
    email_change_confirm_status,
    reauthentication_token,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
)
values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-8000-000000000037',
    'authenticated',
    'authenticated',
    'local3@example.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    null,
    '',
    '',
    '',
    0,
    '',
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"display_name": "本地开发用户3"}'::jsonb,
    false,
    false,
    false,
    now(),
    now()
)
on conflict (id) do update
set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    phone = excluded.phone,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    email_change_token_current = excluded.email_change_token_current,
    email_change_confirm_status = excluded.email_change_confirm_status,
    reauthentication_token = excluded.reauthentication_token,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    is_super_admin = excluded.is_super_admin,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    updated_at = excluded.updated_at;

insert into auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
)
values (
    '00000000-0000-4000-8000-000000000137',
    '00000000-0000-4000-8000-000000000037',
    '00000000-0000-4000-8000-000000000037',
    jsonb_build_object(
        'sub', '00000000-0000-4000-8000-000000000037',
        'email', 'local3@example.test',
        'email_verified', true,
        'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
)
on conflict (provider_id, provider) do update
set
    identity_data = excluded.identity_data,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = excluded.updated_at;

update public.app_user
set
    display_name = '本地开发用户3',
    email = 'local3@example.test',
    status = 'active',
    created_by = id,
    updated_by = id,
    updated_at = now()
where id = '00000000-0000-4000-8000-000000000037';

commit;
-- Account holder seed data for local development.

begin;

-- Holder assignment rule:
-- - User 1 and User 2 are members of the household ledger.
-- - User 3 is not a member of the household ledger.
-- 现金账户指定用户一为单一持有人，与账户维护规则一致。
-- - Paired accounts are assigned one account to each user.
-- - Single non-cash accounts belong to User 1.
-- - JCB belongs to User 2.
insert into public.account_holder (
    id,
    ledger_id,
    account_id,
    user_id,
    role,
    created_by,
    updated_by
)
values
    ('00000000-0000-4000-8000-000000000061', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000031', 'co_owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000063', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000042', '00000000-0000-4000-8000-000000000031', 'co_owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000065', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000043', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000066', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000044', '00000000-0000-4000-8000-000000000034', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000067', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000045', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000068', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000046', '00000000-0000-4000-8000-000000000034', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000069', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000047', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000070', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000048', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000049', '00000000-0000-4000-8000-000000000034', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000050', '00000000-0000-4000-8000-000000000034', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000073', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000074', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000031', 'owner', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031')
on conflict (account_id, user_id) do update
set
    role = excluded.role,
    updated_by = excluded.updated_by,
    updated_at = now();

commit;
-- Local member display color seed data.

begin;

insert into public.ledger_member_display_setting (
    id,
    ledger_id,
    user_id,
    display_color,
    created_by,
    updated_by
)
values
    ('00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', 'sky', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000034', 'sakura', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031')
on conflict (ledger_id, user_id) do update
set
    display_color = excluded.display_color,
    updated_by = excluded.updated_by,
    updated_at = now();

-- The household ledger is created by seed.sql after migrations have already run,
-- so seed its default merchant tags explicitly before creating merchant-tag links.
insert into public.merchant_tags (
    ledger_id,
    name,
    icon,
    sort_order,
    created_by
)
select
    '00000000-0000-4000-8000-000000000032'::uuid,
    defaults.name,
    defaults.icon,
    defaults.sort_order,
    '00000000-0000-4000-8000-000000000031'::uuid
from (
    values
        ('超市', 'supermarket', 0),
        ('便利店', 'convenience-store', 1),
        ('餐饮', 'dining', 2),
        ('百货店', 'department-store', 3),
        ('电商', 'parcel', 4),
        ('旅行', 'airplane', 5),
        ('通讯', 'telecom', 6),
        ('生活', 'home', 7)
) defaults(name, icon, sort_order)
where exists (
    select 1
    from public.ledger
    where id = '00000000-0000-4000-8000-000000000032'
)
and not exists (
    select 1
    from public.merchant_tags
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and is_archived = false
      and lower(name) = lower(defaults.name)
);

-- Merchant tag associations for local merchant-list and design verification.
with seed_merchant_tags(merchant_id, tag_name) as (
    values
        ('00000000-0000-4000-8000-000000001001'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001001'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001002'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001003'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001004'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001004'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001005'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001006'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001007'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001008'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001008'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001009'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001010'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001012'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001012'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001013'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001013'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001014'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001014'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001015'::uuid, '便利店'),
        ('00000000-0000-4000-8000-000000001015'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001017'::uuid, '超市'),
        ('00000000-0000-4000-8000-000000001018'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001019'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001020'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001024'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001024'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001025'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001026'::uuid, '旅行'),
        ('00000000-0000-4000-8000-000000001028'::uuid, '餐饮'),
        ('00000000-0000-4000-8000-000000001034'::uuid, '通讯'),
        ('00000000-0000-4000-8000-000000001036'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001036'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001037'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001037'::uuid, '电商'),
        ('00000000-0000-4000-8000-000000001039'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001039'::uuid, '生活'),
        ('00000000-0000-4000-8000-000000001040'::uuid, '百货店'),
        ('00000000-0000-4000-8000-000000001040'::uuid, '生活')
)
insert into public.merchant_tag_links (merchant_id, tag_id)
select seed_merchant_tags.merchant_id, merchant_tags.id
from seed_merchant_tags
join public.merchant
  on merchant.id = seed_merchant_tags.merchant_id
 and merchant.ledger_id = '00000000-0000-4000-8000-000000000032'
join public.merchant_tags
  on merchant_tags.ledger_id = merchant.ledger_id
 and merchant_tags.name = seed_merchant_tags.tag_name
 and merchant_tags.is_archived = false
on conflict (merchant_id, tag_id) do nothing;

-- Transaction list seed data for local infinite scroll verification.
with seed_records as (
    select
        series_index,
        ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid as record_id,
        ('00000000-0000-4000-8000-' || lpad((910000 + series_index)::text, 12, '0'))::uuid as item_id,
        case when series_index % 10 = 0 then 'income' else 'expense' end as transaction_type,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000005002'::uuid else (array[
            '00000000-0000-4000-8000-000000005021'::uuid,
            '00000000-0000-4000-8000-000000005022'::uuid,
            '00000000-0000-4000-8000-000000005023'::uuid,
            '00000000-0000-4000-8000-000000005029'::uuid,
            '00000000-0000-4000-8000-000000005040'::uuid,
            '00000000-0000-4000-8000-000000005082'::uuid
        ])[((series_index - 1) % 6) + 1] end as category_id,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000001021'::uuid else (array[
            '00000000-0000-4000-8000-000000001001'::uuid,
            '00000000-0000-4000-8000-000000001012'::uuid,
            '00000000-0000-4000-8000-000000001013'::uuid,
            '00000000-0000-4000-8000-000000001008'::uuid,
            '00000000-0000-4000-8000-000000001010'::uuid,
            '00000000-0000-4000-8000-000000001033'::uuid
        ])[((series_index - 1) % 6) + 1] end as merchant_id,
        (array[
            '00000000-0000-4000-8000-000000000041'::uuid,
            '00000000-0000-4000-8000-000000000043'::uuid,
            '00000000-0000-4000-8000-000000000045'::uuid,
            '00000000-0000-4000-8000-000000000047'::uuid
        ])[((series_index - 1) % 4) + 1] as account_id,
        case when series_index % 10 = 0 then 260000::numeric(14,2) else (300 + ((series_index * 137) % 9000))::numeric(14,2) end as amount,
        ('2026-06-05 12:00:00+09'::timestamptz - (series_index * interval '6 hours')) as transaction_at
    from generate_series(1, 100) as series_index
)
insert into public.transaction_record (
    id,
    ledger_id,
    type,
    status,
    transaction_at,
    merchant_id,
    title,
    note,
    discount_amount,
    discount_allocation_method,
    created_by,
    created_at,
    updated_by,
    updated_at
)
select
    record_id,
    '00000000-0000-4000-8000-000000000032',
    transaction_type,
    'active',
    transaction_at,
    merchant_id,
    null,
    'Infinite scroll 模拟记账 #' || series_index,
    0,
    'none',
    '00000000-0000-4000-8000-000000000031',
    transaction_at,
    '00000000-0000-4000-8000-000000000031',
    transaction_at
from seed_records
on conflict (id) do update
set
    type = excluded.type,
    status = excluded.status,
    transaction_at = excluded.transaction_at,
    merchant_id = excluded.merchant_id,
    note = excluded.note,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at;

with seed_records as (
    select
        series_index,
        ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid as record_id,
        ('00000000-0000-4000-8000-' || lpad((910000 + series_index)::text, 12, '0'))::uuid as item_id,
        case when series_index % 10 = 0 then 'income' else 'expense' end as transaction_type,
        case when series_index % 10 = 0 then '00000000-0000-4000-8000-000000005002'::uuid else (array[
            '00000000-0000-4000-8000-000000005021'::uuid,
            '00000000-0000-4000-8000-000000005022'::uuid,
            '00000000-0000-4000-8000-000000005023'::uuid,
            '00000000-0000-4000-8000-000000005029'::uuid,
            '00000000-0000-4000-8000-000000005040'::uuid,
            '00000000-0000-4000-8000-000000005082'::uuid
        ])[((series_index - 1) % 6) + 1] end as category_id,
        (array[
            '00000000-0000-4000-8000-000000000041'::uuid,
            '00000000-0000-4000-8000-000000000043'::uuid,
            '00000000-0000-4000-8000-000000000045'::uuid,
            '00000000-0000-4000-8000-000000000047'::uuid
        ])[((series_index - 1) % 4) + 1] as account_id,
        case when series_index % 10 = 0 then 260000::numeric(14,2) else (300 + ((series_index * 137) % 9000))::numeric(14,2) end as amount,
        ('2026-06-05 12:00:00+09'::timestamptz - (series_index * interval '6 hours')) as transaction_at
    from generate_series(1, 100) as series_index
),
seeded_items as (
insert into public.transaction_item (
    id,
    ledger_id,
    transaction_record_id,
    category_id,
    amount,
    discount_amount,
    balance_delta,
    note,
    sort_order,
    created_by,
    created_at,
    updated_by,
    updated_at
)
select
    item_id,
    '00000000-0000-4000-8000-000000000032',
    record_id,
    category_id,
    amount,
    0,
    null,
    null,
    0,
    '00000000-0000-4000-8000-000000000031',
    transaction_at,
    '00000000-0000-4000-8000-000000000031',
    transaction_at
from seed_records
on conflict (id) do update
set
    category_id = excluded.category_id,
    amount = excluded.amount,
    updated_by = excluded.updated_by,
    updated_at = excluded.updated_at
returning id
)
-- 普通记录明细不保存账户，付款账户登记到测试辅助表后重建付款明细。
insert into tests.normal_item_payment_account (transaction_item_id, account_id)
select item_id, account_id
from seed_records
on conflict (transaction_item_id) do update
set account_id = excluded.account_id;

select tests.sync_normal_transaction_payments(array(
    select ('00000000-0000-4000-8000-' || lpad((900000 + series_index)::text, 12, '0'))::uuid
    from generate_series(1, 100) as series_index
));

-- 初始余额已包含在交易中，只汇总有效交易，避免重复累加。
-- 普通记录取付款明细，转账 / 余额调整取明细（transaction_account_movement）。
with account_balance_deltas as (
    select
        a.id as account_id,
        (coalesce(sum(m.balance_delta) filter (where tr.status = 'active'), 0)::numeric(14,2)) - a.current_balance as balance_delta
    from public.account a
    left join public.transaction_account_movement m
        on m.account_id = a.id
       and m.ledger_id = a.ledger_id
    left join public.transaction_record tr on tr.id = m.transaction_record_id
    where a.ledger_id = '00000000-0000-4000-8000-000000000032'
    group by a.id, a.current_balance
)
select public.apply_account_balance_delta(
    '00000000-0000-4000-8000-000000000032',
    account_id,
    balance_delta,
    '00000000-0000-4000-8000-000000000031'
)
from account_balance_deltas
where balance_delta <> 0;

commit;
