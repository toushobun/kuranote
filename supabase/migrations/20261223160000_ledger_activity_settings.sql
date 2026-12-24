-- 操作记录（#1324）第三步：账本设置、成员、邀请（只记录，不能撤回）与导入摘要。
--
-- 账本 / 成员 / 邀请与商家等相同，由延迟约束触发器在提交时比较上次快照（ledger_entity_activity_state）。
-- 导入：结束时写一条「导入了记录」，撤回导入时写一条「撤回了导入」；导入途中建的商家、分类、账户不逐个记录。
-- 只修改新增的表与函数，不改动已有业务数据。
begin;

alter table public.ledger_activity_target
    drop constraint ledger_activity_target_target_type_check;
alter table public.ledger_activity_target
    add constraint ledger_activity_target_target_type_check
    check (target_type in (
        'transaction_record', 'merchant', 'category', 'account',
        'ledger', 'member', 'invite', 'import'
    ));

alter table public.ledger_entity_activity_state
    drop constraint ledger_entity_activity_state_target_type_check;
alter table public.ledger_entity_activity_state
    add constraint ledger_entity_activity_state_target_type_check
    check (target_type in ('merchant', 'category', 'account', 'ledger', 'member', 'invite'));

-- 只记录、不能撤回的对象种类。
create function public.ledger_activity_log_only_type(p_target_type text)
returns boolean
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select p_target_type in ('ledger', 'member', 'invite', 'import');
$$;

revoke all on function public.ledger_activity_log_only_type(text) from public, anon, authenticated;

-- ── 快照 ──────────────────────────────────────────────────────────────

create function public.ledger_setting_activity_snapshot(p_target_type text, p_target_id uuid)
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
    end;
$$;

revoke all on function public.ledger_setting_activity_snapshot(text, uuid) from public, anon, authenticated;

-- 列表里显示的一行摘要：账本名 / 成员名 / 邀请的待邀请成员名，以及角色。
create function public.ledger_setting_activity_summary(p_snapshot jsonb, p_fallback jsonb)
returns jsonb
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case when p_snapshot is null then null else jsonb_build_object(
        'name', coalesce(p_snapshot ->> 'name', p_fallback ->> 'name', ''),
        'role', p_snapshot ->> 'role',
        'successCount', null,
        'failureCount', null
    ) end;
$$;

revoke all on function public.ledger_setting_activity_summary(jsonb, jsonb) from public, anon, authenticated;

-- ── 捕获 ──────────────────────────────────────────────────────────────

create function public.capture_setting_activity(p_target_type text, p_target_id uuid, p_ledger_id uuid)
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

revoke all on function public.capture_setting_activity(text, uuid, uuid) from public, anon, authenticated;

create function public.capture_setting_activity_trigger()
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
    end case;
    return null;
end;
$$;

revoke all on function public.capture_setting_activity_trigger() from public, anon, authenticated;

create constraint trigger ledger_capture_activity
    after insert or update on public.ledger
    deferrable initially deferred
    for each row execute function public.capture_setting_activity_trigger();
create constraint trigger ledger_member_capture_activity
    after insert or update or delete on public.ledger_member
    deferrable initially deferred
    for each row execute function public.capture_setting_activity_trigger();
create constraint trigger ledger_invite_capture_activity
    after insert or update or delete on public.ledger_invite
    deferrable initially deferred
    for each row execute function public.capture_setting_activity_trigger();

-- ── 导入摘要 ──────────────────────────────────────────────────────────

create function public.import_job_activity_summary(p_job public.import_job)
returns jsonb
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select jsonb_build_object(
        'name', p_job.file_name,
        'role', null,
        'successCount', p_job.success_count,
        'failureCount', p_job.failure_count
    );
$$;

revoke all on function public.import_job_activity_summary(public.import_job) from public, anon, authenticated;

-- 导入结束（含重试后再次结束）时写 / 更新「导入了记录」；撤回导入时另写一条「撤回了导入」。
create function public.capture_import_job_activity()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.capture_import_job_activity() from public, anon, authenticated;

create trigger import_job_capture_activity
    after update of finished_at, undone_at on public.import_job
    for each row execute function public.capture_import_job_activity();

-- 导入途中由导入建 / 改的商家、分类、账户不逐个记录（由导入摘要代表）。
create or replace function public.capture_entity_activity(p_target_type text, p_target_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

-- ── 撤回状态 ──────────────────────────────────────────────────────────

-- 账本设置、成员、邀请、导入：只记录，返回 unsupported。
create or replace function public.ledger_activity_target_undo_status(
    p_activity public.ledger_activity,
    p_target public.ledger_activity_target
)
returns text
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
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

-- ── 读取 ──────────────────────────────────────────────────────────────

-- 筛选分组：「记录」也包含导入，「账本」包含账本设置、成员、邀请。
create function public.ledger_activity_filter_group(p_target_type text)
returns text
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target_type = 'import' then 'transaction_record'
        when p_target_type in ('member', 'invite') then 'ledger'
        else p_target_type
    end;
$$;

revoke all on function public.ledger_activity_filter_group(text) from public, anon, authenticated;

create or replace function public.load_ledger_activities(
    p_ledger_id uuid,
    p_limit integer default 30,
    p_before_created_at timestamptz default null,
    p_before_id uuid default null,
    p_actor_user_id uuid default null,
    p_target_type text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_result jsonb;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_is_active_ledger_member(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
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
                    ) order by t.target_type = 'transaction_record', t.target_id), '[]'::jsonb)
                    from (
                        select t2.*
                        from public.ledger_activity_target t2
                        where t2.activity_id = a.id
                        order by t2.target_type = 'transaction_record', t2.target_id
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
              p_before_created_at is null
              or (a.created_at, a.id) < (p_before_created_at, p_before_id)
          )
        order by a.created_at desc, a.id desc
        limit least(greatest(coalesce(p_limit, 30), 1), 100)
    ) page;

    return v_result;
end;
$$;

-- 已有账本、成员、邀请：补上当前快照（只写新表）。
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'ledger', l.id, l.id, public.ledger_setting_activity_snapshot('ledger', l.id), pg_current_xact_id()
from public.ledger l
where l.setup_status = 'completed';
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'member', lm.id, lm.ledger_id, public.ledger_setting_activity_snapshot('member', lm.id), pg_current_xact_id()
from public.ledger_member lm;
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'invite', li.id, li.ledger_id, public.ledger_setting_activity_snapshot('invite', li.id), pg_current_xact_id()
from public.ledger_invite li;

commit;
