-- 定期记账（#1350）追加：名字、开关、自动记下的时刻，以及区分自动记下的记录。
-- 只加带默认值的列，已有规则保持原样（启用、12:00 自动记下、无名字）。
begin;

alter table public.recurring_entry
    add column name text check (name is null or char_length(name) between 1 and 50),
    add column enabled boolean not null default true,
    -- 「自动记下」在到期日当地的这个时刻写入。
    add column auto_time time not null default '12:00';

-- 自动记下的记录：操作记录里记账人显示为「定期记账」。
alter table public.recurring_entry_occurrence
    add column auto boolean not null default false;

update public.recurring_entry_occurrence o
set auto = true
from public.recurring_entry e
where e.id = o.recurring_entry_id
  and e.due_action = 'auto'
  and o.status = 'recorded';

-- 用户自己记下或跳过的不能标成自动记下。
revoke insert on public.recurring_entry_occurrence from authenticated;
grant insert (recurring_entry_id, due_date, status, transaction_record_id)
    on public.recurring_entry_occurrence to authenticated;

-- 「自动记下」：以规则创建人的身份写入一笔记录（权限、校验与创建人自己记账相同）。
-- 同一规则同一到期日只写一次；已处理过或规则已关闭时返回 null。只给服务端后台（service_role）调用。
create or replace function public.create_recurring_entry_transaction(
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

commit;
