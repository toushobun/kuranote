-- 操作记录（#1324）第二步：商家 / 分类 / 账户的新增、修改、归档、恢复、合并、移动。
--
-- 与记录相同，由延迟约束触发器在事务提交时比较「上次提交后」的快照（ledger_entity_activity_state）。
-- 合并商家 / 分类在同一事务里改到的记录会和商家 / 分类合成同一条操作，撤回时一起恢复。
-- 排序、图标自动抓取、余额变动不算修改（不在快照里）。
-- 只修改新增的表与函数，不改动已有业务数据。
begin;

alter table public.ledger_activity_target
    drop constraint ledger_activity_target_target_type_check;
alter table public.ledger_activity_target
    add constraint ledger_activity_target_target_type_check
    check (target_type in ('transaction_record', 'merchant', 'category', 'account'));

create table public.ledger_entity_activity_state (
    target_type text not null check (target_type in ('merchant', 'category', 'account')),
    target_id uuid not null,
    ledger_id uuid not null,
    snapshot jsonb not null,
    tx_id xid8 not null,
    primary key (target_type, target_id)
);

-- 提交时写操作记录不再对账本行加外键锁：商家等的修改本身不锁账本，
-- 若与持有账本锁（for update）且在等这次修改的事务交错会死锁。删账本时由触发器一起删。
alter table public.ledger_activity drop constraint ledger_activity_ledger_id_fkey;
alter table public.transaction_record_activity_state
    drop constraint transaction_record_activity_state_ledger_id_fkey;

create index ledger_entity_activity_state_ledger_idx on public.ledger_entity_activity_state (ledger_id);
create index transaction_record_activity_state_ledger_idx
    on public.transaction_record_activity_state (ledger_id);

create function public.delete_ledger_activity_on_ledger_delete()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    delete from public.ledger_activity where ledger_id = old.id;
    delete from public.transaction_record_activity_state where ledger_id = old.id;
    delete from public.ledger_entity_activity_state where ledger_id = old.id;
    return old;
end;
$$;

revoke all on function public.delete_ledger_activity_on_ledger_delete() from public, anon, authenticated;

create trigger ledger_delete_activity
    after delete on public.ledger
    for each row execute function public.delete_ledger_activity_on_ledger_delete();

alter table public.ledger_entity_activity_state enable row level security;
revoke all on public.ledger_entity_activity_state from public, anon, authenticated;

-- ── 快照 ──────────────────────────────────────────────────────────────

create function public.ledger_entity_activity_snapshot(p_target_type text, p_target_id uuid)
returns jsonb
language plpgsql
stable
security definer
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
    end if;
    return v_snapshot;
end;
$$;

revoke all on function public.ledger_entity_activity_snapshot(text, uuid) from public, anon, authenticated;

-- 快照过期后仍保留的一行摘要。
create function public.ledger_entity_activity_summary(p_target_type text, p_snapshot jsonb)
returns jsonb
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.ledger_entity_activity_summary(text, jsonb) from public, anon, authenticated;

-- ── 捕获 ──────────────────────────────────────────────────────────────

create function public.capture_entity_activity(p_target_type text, p_target_id uuid)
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

revoke all on function public.capture_entity_activity(text, uuid) from public, anon, authenticated;

create function public.capture_entity_activity_trigger()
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

revoke all on function public.capture_entity_activity_trigger() from public, anon, authenticated;

create constraint trigger merchant_capture_activity
    after insert or update or delete on public.merchant
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();
create constraint trigger merchant_alias_capture_activity
    after insert or update or delete on public.merchant_alias
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();
create constraint trigger merchant_tag_links_capture_activity
    after insert or update or delete on public.merchant_tag_links
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();
create constraint trigger category_capture_activity
    after insert or update or delete on public.category
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();
create constraint trigger account_capture_activity
    after insert or update or delete on public.account
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();
create constraint trigger account_holder_capture_activity
    after insert or update or delete on public.account_holder
    deferrable initially deferred
    for each row execute function public.capture_entity_activity_trigger();

-- 记录只换了商家 / 分类（合并商家、合并分类）时，记录本身的更新时间不一定变，也要记录。
create or replace function public.capture_transaction_record_activity(p_record_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

-- 两个快照只差商家与明细分类（明细 id 不变）。
create function public.transaction_record_activity_reference_only(p_before jsonb, p_after jsonb)
returns boolean
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.transaction_record_activity_reference_only(jsonb, jsonb) from public, anon, authenticated;

-- ── 撤回 ──────────────────────────────────────────────────────────────

-- 只差商家 / 分类的记录：直接改回原商家与明细分类（合并时也是直接改的）。
create function public.revert_transaction_record_references(
    p_ledger_id uuid,
    p_record_id uuid,
    p_before jsonb
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

revoke all on function public.revert_transaction_record_references(uuid, uuid, jsonb) from public, anon, authenticated;

-- 归档 / 取消归档一个商家、分类或账户。
create function public.set_entity_archived(p_target_type text, p_target_id uuid, p_archived boolean)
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
    end if;
end;
$$;

revoke all on function public.set_entity_archived(text, uuid, boolean) from public, anon, authenticated;

-- 把商家、分类或账户改回快照里的样子（含归档状态、别名、标签、持有人）。
create function public.revert_entity_snapshot(p_target_type text, p_target_id uuid, p_before jsonb)
returns void
language plpgsql
security definer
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
    end if;
end;
$$;

revoke all on function public.revert_entity_snapshot(text, uuid, jsonb) from public, anon, authenticated;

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

-- 撤回顺序：先把商家 / 分类 / 账户改回（含取消归档），再处理记录，最后归档撤回新增的对象。
-- 这样合并的撤回能先放回被合并的商家，再把记录改回去。
create function public.ledger_activity_target_undo_phase(p_target public.ledger_activity_target)
returns integer
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when p_target.target_type = 'transaction_record' then 2
        when p_target.change in ('create', 'restore') then 3
        when p_target.change = 'update' then 0
        else 1
    end;
$$;

revoke all on function public.ledger_activity_target_undo_phase(public.ledger_activity_target) from public, anon, authenticated;

create or replace function public.undo_ledger_activity(p_activity_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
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

-- ── 读取 ──────────────────────────────────────────────────────────────

-- 新增按对象种类筛选；商家 / 分类 / 账户排在记录前面（合并时先显示合并的对象）。
drop function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid);

create function public.load_ledger_activities(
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
                  where t4.activity_id = a.id and t4.target_type = p_target_type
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

revoke all on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid, text) from public, anon;
grant execute on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid, text) to authenticated;

-- 已有商家、分类、账户：补上当前快照（只写新表）。
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'merchant', m.id, m.ledger_id, public.ledger_entity_activity_snapshot('merchant', m.id), pg_current_xact_id()
from public.merchant m;
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'category', c.id, c.ledger_id, public.ledger_entity_activity_snapshot('category', c.id), pg_current_xact_id()
from public.category c;
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'account', a.id, a.ledger_id, public.ledger_entity_activity_snapshot('account', a.id), pg_current_xact_id()
from public.account a;

commit;
