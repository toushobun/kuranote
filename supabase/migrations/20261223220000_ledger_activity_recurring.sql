-- 操作记录（#1324）：定期记账规则的新增、修改（含开关）、删除（只记录，不能撤回）。
-- 沿用账本设置的捕获方式（ledger_entity_activity_state 快照，提交时比较）。
begin;

alter table public.ledger_activity_target
    drop constraint ledger_activity_target_target_type_check;
alter table public.ledger_activity_target
    add constraint ledger_activity_target_target_type_check
    check (target_type in (
        'transaction_record', 'merchant', 'category', 'account',
        'ledger', 'member', 'invite', 'import', 'recurring'
    ));

alter table public.ledger_entity_activity_state
    drop constraint ledger_entity_activity_state_target_type_check;
alter table public.ledger_entity_activity_state
    add constraint ledger_entity_activity_state_target_type_check
    check (target_type in ('merchant', 'category', 'account', 'ledger', 'member', 'invite', 'recurring'));

create or replace function public.ledger_activity_log_only_type(p_target_type text)
returns boolean
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select p_target_type in ('ledger', 'member', 'invite', 'import', 'recurring');
$$;

-- 筛选分组：定期记账归在「记录」。
create or replace function public.ledger_activity_filter_group(p_target_type text)
returns text
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target_type in ('import', 'recurring') then 'transaction_record'
        when p_target_type in ('member', 'invite') then 'ledger'
        else p_target_type
    end;
$$;

create or replace function public.ledger_setting_activity_snapshot(p_target_type text, p_target_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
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
        -- 定期记账：生成起始日（关掉再开时自动调整）不算修改；记什么、日期规则只比较是否改过。
        when 'recurring' then (
            select jsonb_build_object(
                'name', e.name,
                'enabled', e.enabled,
                'frequency', e.frequency,
                'dueAction', e.due_action,
                'autoTime', to_char(e.auto_time, 'HH24:MI'),
                'endDate', e.end_date,
                'schedule', md5(jsonb_build_array(
                    e.day_rule, e.day_of_month, e.month, e.weekday,
                    e.holiday_shift, e.holiday_country, e.start_date
                )::text),
                'content', md5(e.template::text)
            )
            from public.recurring_entry e
            where e.id = p_target_id
        )
    end;
$$;

create or replace function public.capture_setting_activity(p_target_type text, p_target_id uuid, p_ledger_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

create or replace function public.capture_setting_activity_trigger()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

create constraint trigger recurring_entry_capture_activity
    after insert or update or delete on public.recurring_entry
    deferrable initially deferred
    for each row execute function public.capture_setting_activity_trigger();

-- 已有规则：补上当前快照（只写新表）。
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'recurring', e.id, e.ledger_id, public.ledger_setting_activity_snapshot('recurring', e.id), pg_current_xact_id()
from public.recurring_entry e;

commit;
