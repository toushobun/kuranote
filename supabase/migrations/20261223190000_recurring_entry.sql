-- 定期记账（#1350）：信用卡还款、房租、水电、工资等按规则重复的记账。
-- 到期日（含中国 / 日本节假日调整）在应用端计算；「自动记下」由每日 Cron 调用
-- create_recurring_entry_transaction 以规则创建人的身份写入记录，「提醒我记账」由用户在记一笔保存。
-- 只新增表与函数，不改动已有数据。
begin;

create table public.recurring_entry (
    id uuid primary key default gen_random_uuid(),
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    created_by uuid not null references public.app_user(id) on delete cascade,
    frequency text not null check (frequency in ('monthly', 'weekly', 'yearly')),
    day_rule text not null default 'fixed'
        check (day_rule in ('fixed', 'first_workday', 'last_workday')),
    -- 31 表示月末；没有该日的月份取当月最后一天。
    day_of_month smallint check (day_of_month between 1 and 31),
    month smallint check (month between 1 and 12),
    -- 0 = 周日 … 6 = 周六
    weekday smallint check (weekday between 0 and 6),
    holiday_shift text not null default 'next'
        check (holiday_shift in ('next', 'previous', 'none')),
    holiday_country text not null check (holiday_country in ('jp', 'cn')),
    due_action text not null check (due_action in ('auto', 'remind')),
    start_date date not null,
    end_date date,
    -- 到期日从这天起才算：新增或修改规则当天之前的日期不补记。
    generate_from date not null,
    -- 记什么：与记一笔的保存内容相同（不含日期）。
    template jsonb not null check (
        jsonb_typeof(template) = 'object'
        and template ->> 'type' in ('expense', 'income', 'transfer')
    ),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (end_date is null or end_date >= start_date),
    check (
        (frequency = 'monthly' and (day_rule <> 'fixed' or day_of_month is not null))
        or (frequency = 'weekly' and day_rule = 'fixed' and weekday is not null)
        or (
            frequency = 'yearly' and day_rule = 'fixed'
            and month is not null and day_of_month is not null
        )
    )
);

create index recurring_entry_ledger_idx on public.recurring_entry (ledger_id, created_at);
create index recurring_entry_auto_idx on public.recurring_entry (due_action)
    where due_action = 'auto';

create trigger recurring_entry_set_updated_at
before update on public.recurring_entry
for each row
execute function public.set_updated_at();

-- 已处理的到期日：记下了（自动或手动）或跳过。没有记录的到期日就是「待记账」。
create table public.recurring_entry_occurrence (
    recurring_entry_id uuid not null references public.recurring_entry(id) on delete cascade,
    due_date date not null,
    status text not null check (status in ('recorded', 'skipped')),
    transaction_record_id uuid references public.transaction_record(id) on delete set null,
    created_at timestamptz not null default now(),
    primary key (recurring_entry_id, due_date)
);

alter table public.recurring_entry enable row level security;
alter table public.recurring_entry_occurrence enable row level security;

revoke all on public.recurring_entry from public, anon, authenticated, service_role;
revoke all on public.recurring_entry_occurrence from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.recurring_entry to authenticated;
grant select, insert on public.recurring_entry_occurrence to authenticated;
-- 每日 Cron 读取全部「自动记下」规则与已处理日期。
grant select on public.recurring_entry to service_role;
grant select on public.recurring_entry_occurrence to service_role;

create policy recurring_entry_member_read
    on public.recurring_entry
    for select
    to authenticated
    using (public.current_user_is_active_ledger_member(ledger_id));

create policy recurring_entry_writer_insert
    on public.recurring_entry
    for insert
    to authenticated
    with check (
        created_by = auth.uid()
        and public.current_user_can_write_ledger(ledger_id)
    );

-- 修改、删除：创建人本人，或账本所有者 / 管理员（与记录的编辑权限一致）。
create policy recurring_entry_owner_update
    on public.recurring_entry
    for update
    to authenticated
    using (
        public.current_user_can_write_ledger(ledger_id)
        and (
            created_by = auth.uid()
            or public.current_user_has_ledger_role(ledger_id, array['owner', 'admin']::text[])
        )
    )
    with check (public.current_user_can_write_ledger(ledger_id));

create policy recurring_entry_owner_delete
    on public.recurring_entry
    for delete
    to authenticated
    using (
        public.current_user_can_write_ledger(ledger_id)
        and (
            created_by = auth.uid()
            or public.current_user_has_ledger_role(ledger_id, array['owner', 'admin']::text[])
        )
    );

create policy recurring_entry_occurrence_member_read
    on public.recurring_entry_occurrence
    for select
    to authenticated
    using (
        exists (
            select 1
            from public.recurring_entry e
            where e.id = recurring_entry_id
              and public.current_user_is_active_ledger_member(e.ledger_id)
        )
    );

-- 待记账：能记账的成员都可以记下或跳过。
create policy recurring_entry_occurrence_writer_insert
    on public.recurring_entry_occurrence
    for insert
    to authenticated
    with check (
        exists (
            select 1
            from public.recurring_entry e
            where e.id = recurring_entry_id
              and public.current_user_can_write_ledger(e.ledger_id)
        )
    );

-- 「自动记下」：以规则创建人的身份写入一笔记录（权限、校验与创建人自己记账相同）。
-- 同一规则同一到期日只写一次；已处理过时返回 null。只给每日 Cron（service_role）调用。
create function public.create_recurring_entry_transaction(
    p_recurring_entry_id uuid,
    p_due_date date,
    p_transaction_at timestamptz,
    p_payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_entry public.recurring_entry%rowtype;
    v_record_id uuid;
begin
    select * into v_entry
    from public.recurring_entry
    where id = p_recurring_entry_id
    for update;

    if not found or v_entry.due_action <> 'auto' then
        return null;
    end if;

    insert into public.recurring_entry_occurrence (recurring_entry_id, due_date, status)
    values (p_recurring_entry_id, p_due_date, 'recorded')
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

revoke all on function public.create_recurring_entry_transaction(uuid, date, timestamptz, jsonb)
    from public, anon, authenticated, service_role;
grant execute on function public.create_recurring_entry_transaction(uuid, date, timestamptz, jsonb)
    to service_role;

commit;
