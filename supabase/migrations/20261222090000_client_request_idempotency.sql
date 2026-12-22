-- #1270：记账保存改为后台上传后，同一次保存可能因断网重发。
-- 客户端为每次保存生成请求 ID，经 PostgREST 请求头 x-client-request-id 传入；
-- 写 transaction_record 的同一事务内登记该 ID，重复的 ID 在其他事务里再次写入时整笔回滚，
-- 保证同一次保存只写入一次。没有该请求头的写入（普通保存、导入等）不受影响。

create table public.client_request (
    request_id uuid primary key,
    ledger_id uuid not null references public.ledger (id) on delete cascade,
    user_id uuid not null,
    transaction_record_id uuid not null,
    transaction_id bigint not null default txid_current(),
    created_at timestamp with time zone not null default now()
);

alter table public.client_request owner to postgres;
alter table public.client_request enable row level security;
-- 只经下面的 security definer 函数读写，不开放任何直接访问。
revoke all on table public.client_request from public, anon, authenticated, service_role;

create index client_request_ledger_id_idx on public.client_request (ledger_id);

create function public.current_client_request_id()
returns uuid
language plpgsql stable
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.current_client_request_id() from public, anon, authenticated, service_role;

create function public.register_client_request()
returns trigger
language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.register_client_request() from public, anon, authenticated, service_role;

create trigger transaction_record_register_client_request
after insert or update on public.transaction_record
for each row execute function public.register_client_request();

-- 后台上传重发前确认这次保存是否已经写入；只能查自己发起的请求。
create function public.get_applied_client_request(p_request_id uuid)
returns uuid
language sql stable security definer
set search_path = pg_catalog, pg_temp
as $$
    select transaction_record_id
    from public.client_request
    where request_id = p_request_id
      and user_id = auth.uid();
$$;

revoke all on function public.get_applied_client_request(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_applied_client_request(uuid) to authenticated;
