-- 操作记录（#1324）：账本里谁对什么做了什么，7 天内可撤回。
-- 第一步只覆盖记录（transaction_record）的新增 / 修改 / 删除。
--
-- 捕获方式：记录及其明细、付款、照片、退款报销关联的每次写入，都由延迟约束触发器在事务提交时
-- 统一处理。transaction_record_activity_state 保存每笔记录「上次提交后」的快照，
-- 提交时与最新状态比较，得到改前 / 改后。一个数据库事务 = 一条操作记录，批量 RPC 自动合成一条。
-- 只修改新增的表与函数，不改动已有记录数据。
begin;

create table public.ledger_activity (
    id uuid primary key default gen_random_uuid(),
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    actor_user_id uuid references public.app_user(id) on delete set null,
    tx_id xid8 not null,
    -- 这条操作是撤回哪条操作产生的；撤回产生的操作不能再撤回。
    undo_of uuid references public.ledger_activity(id) on delete set null,
    undone_at timestamptz,
    undone_by uuid references public.app_user(id) on delete set null,
    created_at timestamptz not null default now(),
    unique (tx_id, ledger_id)
);

create index ledger_activity_ledger_created_idx
    on public.ledger_activity (ledger_id, created_at desc, id desc);
create index ledger_activity_created_idx on public.ledger_activity (created_at);
create index ledger_activity_undo_of_idx on public.ledger_activity (undo_of) where undo_of is not null;

create table public.ledger_activity_target (
    activity_id uuid not null references public.ledger_activity(id) on delete cascade,
    target_type text not null check (target_type in ('transaction_record')),
    target_id uuid not null,
    change text not null check (change in ('create', 'update', 'delete', 'restore')),
    -- 改前 / 改后快照只保留到撤回期限，过后清空，只留 summary。
    before jsonb,
    after jsonb,
    summary jsonb not null,
    primary key (activity_id, target_type, target_id)
);

create index ledger_activity_target_target_idx
    on public.ledger_activity_target (target_type, target_id);

-- 每笔记录上次提交后的快照，用于算出下次操作的「改前」，以及撤回前确认之后没被改过。
create table public.transaction_record_activity_state (
    transaction_record_id uuid primary key
        references public.transaction_record(id) on delete cascade,
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    snapshot jsonb not null,
    tx_id xid8 not null
);

alter table public.ledger_activity enable row level security;
alter table public.ledger_activity_target enable row level security;
alter table public.transaction_record_activity_state enable row level security;

revoke all on public.ledger_activity from public, anon, authenticated;
revoke all on public.ledger_activity_target from public, anon, authenticated;
revoke all on public.transaction_record_activity_state from public, anon, authenticated;
grant select on public.ledger_activity to authenticated;
grant select on public.ledger_activity_target to authenticated;

create policy ledger_activity_member_read
    on public.ledger_activity
    for select
    to authenticated
    using (public.current_user_is_active_ledger_member(ledger_id));

create policy ledger_activity_target_member_read
    on public.ledger_activity_target
    for select
    to authenticated
    using (
        exists (
            select 1
            from public.ledger_activity a
            where a.id = activity_id
              and public.current_user_is_active_ledger_member(a.ledger_id)
        )
    );

-- 撤回期限（天）。快照清理、撤回判断共用。
create function public.ledger_activity_undo_days()
returns integer
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select 7;
$$;

revoke all on function public.ledger_activity_undo_days() from public, anon;
grant execute on function public.ledger_activity_undo_days() to authenticated, service_role;

-- 记录的完整快照：撤回修改时据此恢复，比较时据此判断之后有没有被改过。
create function public.transaction_record_activity_snapshot(p_record_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select jsonb_build_object(
        'type', r.type,
        'status', r.status,
        'transactionAt', r.transaction_at,
        'merchantId', r.merchant_id,
        'title', r.title,
        'note', r.note,
        'items', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', ti.id,
                'accountId', ti.account_id,
                'categoryId', ti.category_id,
                'amount', ti.amount,
                'balanceDelta', ti.balance_delta,
                'specialStatus', ti.special_status,
                'manuallySettled', ti.manually_settled
            ) order by ti.sort_order, ti.id), '[]'::jsonb)
            from public.transaction_item ti
            where ti.transaction_record_id = r.id
        ),
        'payments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'accountId', p.account_id,
                'amount', p.amount
            ) order by p.sort_order, p.id), '[]'::jsonb)
            from public.transaction_payment p
            where p.transaction_record_id = r.id
        ),
        -- 这笔记录与其他记录之间的退款 / 报销关联（任一方向）。有关联的记录只记录、不能撤回。
        'linked', exists (
            select 1
            from public.transaction_item ti
            where ti.transaction_record_id = r.id
              and (
                  exists (
                      select 1 from public.transaction_item_refund_link l
                      where l.refunded_item_id = ti.id or l.refund_income_item_id = ti.id
                  )
                  or exists (
                      select 1 from public.transaction_item_reimbursement_link l
                      where l.target_expense_item_id = ti.id
                         or l.reimbursement_income_item_id = ti.id
                  )
              )
        ),
        'attachments', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'id', a.id,
                'storagePath', a.storage_path,
                'thumbnailPath', a.thumbnail_path,
                'byteSize', a.byte_size,
                'width', a.width,
                'height', a.height,
                'createdBy', a.created_by
            ) order by a.sort_order, a.id), '[]'::jsonb)
            from public.transaction_attachment a
            where a.transaction_record_id = r.id
        )
    )
    from public.transaction_record r
    where r.id = p_record_id;
$$;

revoke all on function public.transaction_record_activity_snapshot(uuid) from public, anon, authenticated;

-- 列表上显示的一行摘要（快照过期后仍保留）：金额、账户（用于币种）、商家、日期。
create function public.transaction_record_activity_summary(p_snapshot jsonb)
returns jsonb
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
    select case when p_snapshot is null then null else jsonb_build_object(
        'type', p_snapshot ->> 'type',
        'merchantId', p_snapshot -> 'merchantId',
        'transactionAt', p_snapshot -> 'transactionAt',
        'amount', case p_snapshot ->> 'type'
            when 'normal' then (
                select coalesce(sum((i ->> 'amount')::numeric), 0)
                from jsonb_array_elements(p_snapshot -> 'items') i
            )
            when 'transfer' then (
                select (i ->> 'amount')::numeric
                from jsonb_array_elements(p_snapshot -> 'items') i
                where i -> 'categoryId' = 'null'::jsonb
                  and (i ->> 'balanceDelta')::numeric < 0
                limit 1
            )
            else (
                select (i ->> 'balanceDelta')::numeric
                from jsonb_array_elements(p_snapshot -> 'items') i
                limit 1
            )
        end,
        'accountId', coalesce(
            p_snapshot -> 'payments' -> 0 -> 'accountId',
            (
                select i -> 'accountId'
                from jsonb_array_elements(p_snapshot -> 'items') i
                where i -> 'accountId' <> 'null'::jsonb
                order by (i ->> 'balanceDelta')::numeric
                limit 1
            )
        )
    ) end;
$$;

revoke all on function public.transaction_record_activity_summary(jsonb) from public, anon, authenticated;

-- 提交时处理一笔记录：刷新快照，并在有用户操作时写进当前事务的操作记录。
create function public.capture_transaction_record_activity(p_record_id uuid)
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

    -- 同一事务里同一笔记录只处理一次（每行写入都会触发一次）。
    if v_has_state and v_state.tx_id = v_tx then
        return;
    end if;

    v_after := public.transaction_record_activity_snapshot(p_record_id);

    insert into public.transaction_record_activity_state (transaction_record_id, ledger_id, snapshot, tx_id)
    values (p_record_id, v_record.ledger_id, v_after, v_tx)
    on conflict (transaction_record_id) do update
        set snapshot = excluded.snapshot, tx_id = excluded.tx_id;

    -- 服务端后台处理（Cron 等）没有操作人，不记录。
    if v_actor is null then
        return;
    end if;
    if v_has_state and v_state.snapshot = v_after then
        return;
    end if;
    -- 只记录这次操作直接改到的记录；被关联记录连带重算状态的不单独记录。
    if v_record.updated_at <> now() then
        return;
    end if;
    -- 撤回导入时逐笔删除的记录由导入记录自己负责。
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

revoke all on function public.capture_transaction_record_activity(uuid) from public, anon, authenticated;

create function public.capture_transaction_activity_trigger()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_new jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
    v_old jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
    v_record_id uuid;
begin
    if tg_table_name = 'transaction_record' then
        perform public.capture_transaction_record_activity((coalesce(v_new, v_old) ->> 'id')::uuid);
    elsif tg_table_name in ('transaction_item', 'transaction_payment', 'transaction_attachment') then
        perform public.capture_transaction_record_activity((v_new ->> 'transaction_record_id')::uuid);
        perform public.capture_transaction_record_activity((v_old ->> 'transaction_record_id')::uuid);
    else
        -- 退款 / 报销关联：两端记录都处理。
        for v_record_id in
            select ti.transaction_record_id
            from public.transaction_item ti
            where ti.id in (
                (coalesce(v_new, v_old) ->> 'refunded_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'refund_income_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'target_expense_item_id')::uuid,
                (coalesce(v_new, v_old) ->> 'reimbursement_income_item_id')::uuid
            )
        loop
            perform public.capture_transaction_record_activity(v_record_id);
        end loop;
    end if;
    return null;
end;
$$;

revoke all on function public.capture_transaction_activity_trigger() from public, anon, authenticated;

create constraint trigger transaction_record_capture_activity
    after insert or update or delete on public.transaction_record
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();
create constraint trigger transaction_item_capture_activity
    after insert or update or delete on public.transaction_item
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();
create constraint trigger transaction_payment_capture_activity
    after insert or update or delete on public.transaction_payment
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();
create constraint trigger transaction_attachment_capture_activity
    after insert or update or delete on public.transaction_attachment
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();
create constraint trigger transaction_item_refund_link_capture_activity
    after insert or update or delete on public.transaction_item_refund_link
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();
create constraint trigger transaction_item_reimbursement_link_capture_activity
    after insert or update or delete on public.transaction_item_reimbursement_link
    deferrable initially deferred
    for each row execute function public.capture_transaction_activity_trigger();

-- 导入的记录不逐笔记录：导入单元写回记录 ID 时，删掉这笔记录的「新增」操作。
create function public.forget_import_job_unit_activity()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    if new.transaction_record_id is null
       or new.transaction_record_id is not distinct from old.transaction_record_id then
        return null;
    end if;
    with removed as (
        delete from public.ledger_activity_target t
        where t.target_type = 'transaction_record'
          and t.target_id = new.transaction_record_id
          and t.change = 'create'
        returning t.activity_id
    )
    delete from public.ledger_activity a
    where a.id in (select activity_id from removed)
      and not exists (
          select 1 from public.ledger_activity_target t where t.activity_id = a.id
      );
    return null;
end;
$$;

revoke all on function public.forget_import_job_unit_activity() from public, anon, authenticated;

create trigger import_job_unit_forget_activity
    after update of transaction_record_id on public.import_job_unit
    for each row
    execute function public.forget_import_job_unit_activity();

-- 已删除的记录只允许「撤回删除」恢复为有效；权限与修改记录相同（管理员，或普通成员自己记的）。
-- current_user_can_mutate_transaction 只认有效记录，这里单独判断已删除的记录。
create or replace function public.enforce_transaction_record_permission()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    if tg_op = 'DELETE' and public.ledger_deletion_allows_delete(old.ledger_id) then
        return old;
    end if;
    if auth.uid() is null then
        if tg_op = 'DELETE' then
            return old;
        end if;
        return new;
    end if;

    if tg_op = 'INSERT' then
        if not public.current_user_can_write_ledger(new.ledger_id)
           or new.created_by is distinct from auth.uid() then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
        return new;
    end if;

    if tg_op = 'UPDATE' and old.status = 'deleted' then
        if new.status <> 'active'
           or old.created_by is distinct from new.created_by
           or not exists (
               select 1
               from public.ledger_member lm
               join public.app_user au on au.id = lm.user_id
               where lm.ledger_id = old.ledger_id
                 and lm.user_id = auth.uid()
                 and lm.status = 'active'
                 and au.status = 'active'
                 and (
                     lm.role in ('owner', 'admin')
                     or (lm.role = 'member' and old.created_by = auth.uid())
                 )
           ) then
            raise exception 'permission_denied' using errcode = '42501';
        end if;
        return new;
    end if;

    if not public.current_user_can_mutate_transaction(old.ledger_id, old.id) then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'UPDATE' and old.created_by is distinct from new.created_by then
        raise exception 'permission_denied' using errcode = '42501';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;

-- 恢复已删除的记录：与删除相反，状态改回有效并把余额重新计入。
create function public.restore_transaction_record(p_ledger_id uuid, p_transaction_record_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_user_id uuid := auth.uid();
    v_account_id uuid;
    v_account_delta numeric(14,2);
begin
    if v_user_id is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_can_write_ledger(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;

    perform 1 from public.ledger l where l.id = p_ledger_id for update;

    update public.transaction_record tr
    set status = 'active',
        deleted_by = null,
        deleted_at = null,
        updated_by = v_user_id,
        updated_at = now()
    where tr.id = p_transaction_record_id
      and tr.ledger_id = p_ledger_id
      and tr.status = 'deleted';
    if not found then
        raise exception 'transaction_not_found' using errcode = '22023';
    end if;

    -- 已归档账户由 apply_account_balance_delta 拒绝，与删除时一致。
    for v_account_id, v_account_delta in
        select m.account_id, sum(m.balance_delta)
        from public.transaction_account_movement m
        where m.transaction_record_id = p_transaction_record_id
          and m.ledger_id = p_ledger_id
        group by m.account_id
        order by m.account_id
    loop
        perform public.apply_account_balance_delta(p_ledger_id, v_account_id, v_account_delta, v_user_id);
    end loop;
end;
$$;

revoke all on function public.restore_transaction_record(uuid, uuid) from public, anon, authenticated;

-- 把被这次修改删掉的照片放回去（文件在撤回期限内还没从存储删除）。
create function public.restore_transaction_record_attachments(p_ledger_id uuid, p_record_id uuid, p_snapshot jsonb)
returns uuid[]
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_attachment jsonb;
    v_ids uuid[] := array[]::uuid[];
begin
    for v_attachment in select * from jsonb_array_elements(p_snapshot -> 'attachments')
    loop
        if not exists (
            select 1 from public.transaction_attachment a where a.id = (v_attachment ->> 'id')::uuid
        ) then
            insert into public.transaction_attachment (
                id, ledger_id, transaction_record_id, status, storage_path, thumbnail_path,
                byte_size, width, height, created_by
            ) values (
                (v_attachment ->> 'id')::uuid, p_ledger_id, p_record_id, 'uploaded',
                v_attachment ->> 'storagePath', v_attachment ->> 'thumbnailPath',
                (v_attachment ->> 'byteSize')::integer, (v_attachment ->> 'width')::integer,
                (v_attachment ->> 'height')::integer, (v_attachment ->> 'createdBy')::uuid
            );
            delete from public.transaction_attachment_storage_deletion d
            where d.storage_path = v_attachment ->> 'storagePath'
              and d.thumbnail_path = v_attachment ->> 'thumbnailPath';
        end if;
        v_ids := array_append(v_ids, (v_attachment ->> 'id')::uuid);
    end loop;
    return v_ids;
end;
$$;

revoke all on function public.restore_transaction_record_attachments(uuid, uuid, jsonb) from public, anon, authenticated;

-- 撤回一笔记录的修改：用改前快照调用正式的修改 RPC，校验与余额计算都沿用原有逻辑。
create function public.revert_transaction_record_update(p_ledger_id uuid, p_record_id uuid, p_before jsonb)
returns void
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_items jsonb;
    v_payments jsonb;
    v_from jsonb;
    v_to jsonb;
    v_fee jsonb;
begin
    if p_before ->> 'type' = 'normal' then
        select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
            'id', case when exists (
                select 1 from public.transaction_item ti
                where ti.id = (i ->> 'id')::uuid and ti.transaction_record_id = p_record_id
            ) then i ->> 'id' end,
            'amount', i -> 'amount',
            'categoryId', i -> 'categoryId',
            'specialStatus', i -> 'specialStatus',
            'manuallySettled', i -> 'manuallySettled'
        )) order by ordinality), '[]'::jsonb)
        into v_items
        from jsonb_array_elements(p_before -> 'items') with ordinality as e(i, ordinality);

        -- 单账户付款不提交金额（与前端一致）。
        select coalesce(jsonb_agg(case
            when jsonb_array_length(p_before -> 'payments') = 1 then jsonb_build_object('accountId', p -> 'accountId')
            else p
        end order by ordinality), '[]'::jsonb)
        into v_payments
        from jsonb_array_elements(p_before -> 'payments') with ordinality as e(p, ordinality);

        perform public.update_transaction(
            p_ledger_id, p_record_id, 'normal',
            (p_before ->> 'transactionAt')::timestamptz,
            v_items, v_payments,
            (p_before ->> 'merchantId')::uuid,
            p_before ->> 'note',
            public.restore_transaction_record_attachments(p_ledger_id, p_record_id, p_before)
        );
    elsif p_before ->> 'type' = 'transfer' then
        select i into v_from from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' = 'null'::jsonb and (i ->> 'balanceDelta')::numeric < 0 limit 1;
        select i into v_to from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' = 'null'::jsonb and (i ->> 'balanceDelta')::numeric > 0 limit 1;
        select i into v_fee from jsonb_array_elements(p_before -> 'items') i
        where i -> 'categoryId' <> 'null'::jsonb limit 1;

        perform public.update_transfer_transaction(
            p_ledger_id, p_record_id,
            (p_before ->> 'transactionAt')::timestamptz,
            (v_from ->> 'amount')::numeric,
            (v_from ->> 'accountId')::uuid,
            (v_to ->> 'accountId')::uuid,
            p_before ->> 'note',
            (v_to ->> 'amount')::numeric,
            (v_fee ->> 'amount')::numeric
        );
    else
        perform public.update_balance_adjustment_transaction(
            p_ledger_id, p_record_id,
            (p_before ->> 'transactionAt')::timestamptz,
            p_before ->> 'note'
        );
    end if;
end;
$$;

revoke all on function public.revert_transaction_record_update(uuid, uuid, jsonb) from public, anon, authenticated;

-- 某个对象现在能不能撤回：ok / changed（之后又被改过或删除）/ linked（有退款报销关联）/
-- forbidden（没有权限）/ expired / done（已撤回或本身是撤回）。
create function public.ledger_activity_target_undo_status(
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
        when coalesce((p_target.before ->> 'linked')::boolean, false)
             or coalesce((p_target.after ->> 'linked')::boolean, false)
            then 'linked'
        when not exists (
            select 1
            from public.transaction_record_activity_state s
            where s.transaction_record_id = p_target.target_id
              and s.snapshot = p_target.after
        ) then 'changed'
        -- 权限与修改记录相同：管理员，或普通成员自己记的。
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

revoke all on function public.ledger_activity_target_undo_status(public.ledger_activity, public.ledger_activity_target) from public, anon, authenticated;

-- 操作记录一页（新的在前）。成员都能看；undoStatus 由服务端判断。
create function public.load_ledger_activities(
    p_ledger_id uuid,
    p_limit integer default 30,
    p_before_created_at timestamptz default null,
    p_before_id uuid default null,
    p_actor_user_id uuid default null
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
                'targetCount', (select count(*) from public.ledger_activity_target t where t.activity_id = a.id),
                'targets', (
                    select coalesce(jsonb_agg(jsonb_build_object(
                        'targetType', t.target_type,
                        'targetId', t.target_id,
                        'change', t.change,
                        'summary', t.summary,
                        'undoStatus', public.ledger_activity_target_undo_status(a, t),
                        -- 改前 / 改后只给单个对象的操作（详情里显示对比）。
                        'before', case when target_count.n = 1 then t.before end,
                        'after', case when target_count.n = 1 then t.after end
                    ) order by t.target_id), '[]'::jsonb)
                    from (
                        select * from public.ledger_activity_target t2
                        where t2.activity_id = a.id
                        order by t2.target_id
                        limit 50
                    ) t
                    cross join (
                        select count(*) as n from public.ledger_activity_target t3 where t3.activity_id = a.id
                    ) target_count
                )
            ) as row_data
        from public.ledger_activity a
        where a.ledger_id = p_ledger_id
          and (p_actor_user_id is null or a.actor_user_id = p_actor_user_id)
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

revoke all on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid) from public, anon;
grant execute on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid) to authenticated;

-- 撤回一条操作：能撤的对象照撤，之后又被改过等不能撤的保持现状。一个都撤不了时报错。
create function public.undo_ledger_activity(p_activity_id uuid)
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

    -- 与记账写入相同的账本锁，避免与同时进行的修改交错。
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
        order by t.target_id
    loop
        if public.ledger_activity_target_undo_status(v_activity, v_target) <> 'ok' then
            v_skipped := v_skipped + 1;
            continue;
        end if;
        begin
            if v_target.change in ('create', 'restore') then
                perform public.void_transaction(v_activity.ledger_id, v_target.target_id);
            elsif v_target.change = 'delete' then
                perform public.restore_transaction_record(v_activity.ledger_id, v_target.target_id);
            else
                perform public.revert_transaction_record_update(
                    v_activity.ledger_id, v_target.target_id, v_target.before
                );
            end if;
            v_undone := v_undone + 1;
        exception when others then
            -- 权限不足、账户已归档、分类商家已归档等：这一笔保持现状。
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

revoke all on function public.undo_ledger_activity(uuid) from public, anon;
grant execute on function public.undo_ledger_activity(uuid) to authenticated;

-- 每天清理：快照只留撤回期限，摘要留 90 天。
create function public.cleanup_ledger_activity()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_cleared integer;
    v_deleted integer;
begin
    update public.ledger_activity_target t
    set before = null, after = null
    from public.ledger_activity a
    where a.id = t.activity_id
      and a.created_at < now() - make_interval(days => public.ledger_activity_undo_days())
      and (t.before is not null or t.after is not null);
    get diagnostics v_cleared = row_count;

    delete from public.ledger_activity a
    where a.created_at < now() - interval '90 days';
    get diagnostics v_deleted = row_count;

    return jsonb_build_object('cleared', v_cleared, 'deleted', v_deleted);
end;
$$;

revoke all on function public.cleanup_ledger_activity() from public, anon, authenticated;
grant execute on function public.cleanup_ledger_activity() to service_role;

-- 已有记录：补上当前快照（只写新表，不改记录本身）。
insert into public.transaction_record_activity_state (transaction_record_id, ledger_id, snapshot, tx_id)
select r.id, r.ledger_id, public.transaction_record_activity_snapshot(r.id), pg_current_xact_id()
from public.transaction_record r;

commit;
