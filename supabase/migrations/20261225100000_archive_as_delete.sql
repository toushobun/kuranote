-- 「归档」改为可撤回的「删除」（#1437）第一步：
-- 1. 商家分类（merchant_tags）的新增、修改、删除写进操作记录，删除可在 7 天内撤回。
-- 2. 定期记账记下的那笔被删除时，这一期改为「跳过」；撤回删除后改回「已记」。
-- 只修改函数与触发器，不改动已有业务数据（只给已有商家分类补上当前快照）。
begin;

alter table public.ledger_activity_target
    drop constraint ledger_activity_target_target_type_check,
    add constraint ledger_activity_target_target_type_check check (target_type = any (array[
        'transaction_record', 'merchant', 'category', 'account', 'merchant_tag',
        'ledger', 'member', 'invite', 'import', 'recurring'
    ]));
alter table public.ledger_entity_activity_state
    drop constraint ledger_entity_activity_state_target_type_check,
    add constraint ledger_entity_activity_state_target_type_check check (target_type = any (array[
        'merchant', 'category', 'account', 'merchant_tag', 'ledger', 'member', 'invite', 'recurring'
    ]));

-- ── 快照与捕获 ────────────────────────────────────────────────────────

create or replace function public.ledger_entity_activity_snapshot(p_target_type text, p_target_id uuid) returns jsonb
    language plpgsql stable security definer
    set search_path = pg_catalog, pg_temp
as $$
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


create or replace function public.capture_entity_activity(p_target_type text, p_target_id uuid) returns void
    language plpgsql security definer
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


create or replace function public.capture_entity_activity_trigger()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

create constraint trigger merchant_tags_capture_activity
    after insert or update or delete on public.merchant_tags
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();

-- ── 撤回 ──────────────────────────────────────────────────────────────

-- 删除商家分类时同时去掉它与商家的关联（与 archive_merchant_tag 相同）。
create or replace function public.set_entity_archived(p_target_type text, p_target_id uuid, p_archived boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

create or replace function public.revert_entity_snapshot(p_target_type text, p_target_id uuid, p_before jsonb) returns void
    language plpgsql security definer
    set search_path = pg_catalog, pg_temp
as $$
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


-- 先恢复商家分类，再把商家改回（商家的分类关联只会连到有效的商家分类）。
create or replace function public.ledger_activity_target_undo_phase(p_target public.ledger_activity_target)
returns integer
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target.target_type = 'transaction_record' then 2
        when p_target.change in ('create', 'restore') then 3
        when p_target.target_type = 'merchant_tag' then -1
        when p_target.change = 'update' then 0
        else 1
    end;
$$;

-- ── 读取 ──────────────────────────────────────────────────────────────

-- 商家分类归在「商家」筛选。
create or replace function public.ledger_activity_filter_group(p_target_type text)
returns text
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target_type = 'import' then 'transaction_record'
        when p_target_type in ('member', 'invite') then 'ledger'
        when p_target_type = 'merchant_tag' then 'merchant'
        else p_target_type
    end;
$$;

-- 商家分类排在它影响到的商家前面（超过 50 个对象时也一定返回）。
create or replace function public.load_ledger_activities(p_ledger_id uuid, p_limit integer default 30, p_before_created_at timestamptz default null, p_before_id uuid default null, p_actor_user_id uuid default null, p_target_type text default null) returns jsonb
    language plpgsql stable security definer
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
              p_before_created_at is null
              or (a.created_at, a.id) < (p_before_created_at, p_before_id)
          )
        order by a.created_at desc, a.id desc
        limit least(greatest(coalesce(p_limit, 30), 1), 100)
    ) page;

    return v_result;
end;
$$;


-- ── 定期记账那一期 ────────────────────────────────────────────────────

create or replace function public.sync_recurring_occurrence_on_record_status()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    update public.recurring_entry_occurrence o
    set status = case when new.status = 'deleted' then 'skipped' else 'recorded' end
    where o.transaction_record_id = new.id
      and o.status = case when new.status = 'deleted' then 'recorded' else 'skipped' end;
    return null;
end;
$$;

revoke all on function public.sync_recurring_occurrence_on_record_status() from public, anon, authenticated;

create trigger transaction_record_sync_recurring_occurrence
    after update of status on public.transaction_record
    for each row
    when (old.status is distinct from new.status)
    execute function public.sync_recurring_occurrence_on_record_status();

-- 已有商家分类：补上当前快照（只写操作记录的快照表）。
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'merchant_tag', mt.id, mt.ledger_id, public.ledger_entity_activity_snapshot('merchant_tag', mt.id), pg_current_xact_id()
from public.merchant_tags mt
on conflict (target_type, target_id) do nothing;

commit;
