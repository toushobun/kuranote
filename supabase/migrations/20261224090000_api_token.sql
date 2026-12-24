-- API 令牌（#1402）：外部程序（自建 GPT 等）不经网页登录，带令牌直接调用 API。
-- 数据库只存令牌的 SHA-256 哈希；每个令牌限定一个账本，分「只读」与「可记账」。
-- 令牌认证通过后，服务端为令牌所属用户签发短期 JWT，所有接口仍经 RLS 读写。
begin;

create table public.api_token (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.app_user(id) on delete cascade,
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    name text not null check (char_length(btrim(name)) between 1 and 50),
    -- 令牌原文的 SHA-256（十六进制）；原文只在生成时显示一次。
    token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
    -- 令牌开头几位，列表里用来分辨是哪一个。
    token_prefix text not null check (char_length(token_prefix) between 4 and 16),
    can_write boolean not null default false,
    -- null = 永久有效。
    expires_at timestamptz,
    last_used_at timestamptz,
    revoked_at timestamptz,
    created_at timestamptz not null default now()
);

create index api_token_user_created_idx on public.api_token (user_id, created_at desc);
create index api_token_ledger_id_idx on public.api_token (ledger_id);

alter table public.api_token enable row level security;

revoke all on public.api_token from public, anon, authenticated;
-- 网页里只能查看、新建自己的令牌，以及作废（只能写 revoked_at）。
grant select (
    id, user_id, ledger_id, name, token_prefix, can_write,
    expires_at, last_used_at, revoked_at, created_at
) on public.api_token to authenticated;
grant insert (user_id, ledger_id, name, token_hash, token_prefix, can_write, expires_at)
    on public.api_token to authenticated;
grant update (revoked_at) on public.api_token to authenticated;

create policy api_token_owner_read
    on public.api_token
    for select
    to authenticated
    using (user_id = auth.uid());

create policy api_token_owner_insert
    on public.api_token
    for insert
    to authenticated
    with check (
        user_id = auth.uid()
        and public.current_user_is_active_ledger_member(ledger_id)
        and (expires_at is null or expires_at > now())
    );

create policy api_token_owner_revoke
    on public.api_token
    for update
    to authenticated
    using (user_id = auth.uid() and revoked_at is null)
    with check (user_id = auth.uid() and revoked_at is not null);

-- 令牌认证：只给服务端（service_role）调用。令牌有效、用户与账本成员资格都还有效时返回令牌信息，
-- 并顺带更新上次使用时间（一分钟内重复使用不再写入，避免每个请求都写一次）。
create function public.authenticate_api_token(p_token_hash text)
returns table (
    token_id uuid,
    user_id uuid,
    ledger_id uuid,
    can_write boolean
)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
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

revoke all on function public.authenticate_api_token(text) from public, anon, authenticated;
grant execute on function public.authenticate_api_token(text) to service_role;

-- 操作记录标出经 API 令牌写入的操作：令牌签发的 JWT 带 api_token_id，插入操作记录时自动带上。
alter table public.ledger_activity
    add column api_token_id uuid
        references public.api_token(id) on delete set null
        default nullif(auth.jwt() ->> 'api_token_id', '')::uuid;

create index ledger_activity_api_token_id_idx
    on public.ledger_activity (api_token_id) where api_token_id is not null;

commit;
