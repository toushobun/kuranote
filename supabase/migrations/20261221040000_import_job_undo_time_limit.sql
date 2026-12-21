-- 后台导入（#1242）：撤回只在导入结束后 30 分钟内可用；限时内强制删除，
-- 关联着这次导入的支出的退款/报销（不是这次导入的）一起删除。
begin;

-- 开始撤回的时间：限时内开始的撤回，中途失败后过了限时也可以接着删完。
alter table public.import_job add column undo_started_at timestamptz;

-- 关联着这次导入的记录、但不是这次导入的退款/报销记录。
create function public.import_job_linked_income_records(p_job_id uuid, p_ledger_id uuid)
returns table (transaction_record_id uuid)
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select distinct income_record.id
    from public.import_job_active_records(p_job_id, p_ledger_id) active_row
    join public.transaction_item target_item
      on target_item.ledger_id = p_ledger_id
     and target_item.transaction_record_id = active_row.transaction_record_id
    join (
        select refund_link.refunded_item_id as target_item_id,
               refund_link.refund_income_item_id as income_item_id
        from public.transaction_item_refund_link refund_link
        where refund_link.ledger_id = p_ledger_id
        union all
        select reimbursement_link.target_expense_item_id,
               reimbursement_link.reimbursement_income_item_id
        from public.transaction_item_reimbursement_link reimbursement_link
        where reimbursement_link.ledger_id = p_ledger_id
    ) link_row
      on link_row.target_item_id = target_item.id
    join public.transaction_item income_item
      on income_item.ledger_id = p_ledger_id
     and income_item.id = link_row.income_item_id
    join public.transaction_record income_record
      on income_record.ledger_id = p_ledger_id
     and income_record.id = income_item.transaction_record_id
     and income_record.status = 'active'
    where not exists (
        select 1
        from public.import_job_active_records(p_job_id, p_ledger_id) imported_row
        where imported_row.transaction_record_id = income_record.id
    );
$$;

revoke all on function public.import_job_linked_income_records(uuid, uuid) from public, anon, authenticated;

-- 导入结束后 30 分钟内，或已经开始撤回（接着删完）。
create function public.import_job_undo_available(p_job public.import_job)
returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select p_job.undo_started_at is not null
        or (p_job.finished_at is not null
            and p_job.finished_at >= now() - interval '30 minutes');
$$;

revoke all on function public.import_job_undo_available(public.import_job) from public, anon, authenticated;

drop function public.import_job_undo_summary(uuid);

-- 撤回确认弹窗：会删除的记录、照片、导入完成后又改过的笔数，以及一起删除的关联退款/报销笔数。
create function public.import_job_undo_summary(p_job_id uuid)
returns table (
    record_count integer,
    photo_count integer,
    edited_count integer,
    linked_count integer
)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_job public.import_job;
begin
    v_job := public.require_own_import_job(p_job_id);
    if not public.import_job_undo_available(v_job) then
        raise exception 'import_undo_expired'
            using errcode = 'P0001', detail = 'import_undo_expired';
    end if;
    return query
    with linked as (
        select linked_row.transaction_record_id
        from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
    ),
    deleted as (
        select active_row.transaction_record_id
        from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        union all
        select linked.transaction_record_id from linked
    )
    select
        (select count(*)::integer
         from public.import_job_active_records(p_job_id, v_job.ledger_id)),
        (select count(*)::integer
         from public.transaction_attachment attachment_row
         join deleted on deleted.transaction_record_id = attachment_row.transaction_record_id
         where attachment_row.ledger_id = v_job.ledger_id),
        (select count(*)::integer
         from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
         where v_job.finished_at is not null
           and active_row.updated_at > v_job.finished_at),
        (select count(*)::integer from linked);
end;
$$;

revoke all on function public.import_job_undo_summary(uuid) from public, anon;
grant execute on function public.import_job_undo_summary(uuid) to authenticated;

-- 撤回这次导入：先删关联着导入支出的退款/报销（含不是这次导入的），再删其他记录；
-- 每次最多删 p_limit 笔，返回剩余笔数；全部删完时记下撤回时间。
create or replace function public.undo_import_job(p_job_id uuid, p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_job public.import_job;
    v_record_id uuid;
    v_remaining integer;
begin
    v_job := public.require_own_import_job(p_job_id);
    if v_job.undone_at is not null then
        return 0;
    end if;
    if v_job.status not in ('completed', 'stopped') then
        raise exception 'import_job_not_finished'
            using errcode = '22023', detail = 'import_job_not_finished';
    end if;
    if not public.import_job_undo_available(v_job) then
        raise exception 'import_undo_expired'
            using errcode = 'P0001', detail = 'import_undo_expired';
    end if;
    if p_limit is null or p_limit < 1 or p_limit > 500 then
        raise exception 'import_undo_limit_invalid'
            using errcode = '22023', detail = 'import_undo_limit_invalid';
    end if;

    -- 已归档账户的记录不能删除（与删除单笔记录的口径一致）。
    if exists (
        select 1
        from (
            select active_row.transaction_record_id
            from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
            union all
            select linked_row.transaction_record_id
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
        ) record_row
        join public.transaction_account_movement movement_row
          on movement_row.ledger_id = v_job.ledger_id
         and movement_row.transaction_record_id = record_row.transaction_record_id
        join public.account account_row
          on account_row.ledger_id = movement_row.ledger_id
         and account_row.id = movement_row.account_id
        where account_row.is_archived
    ) then
        raise exception 'import_undo_account_archived'
            using errcode = 'P0001', detail = 'import_undo_account_archived';
    end if;

    if v_job.undo_started_at is null then
        update public.import_job
        set undo_started_at = now(), updated_at = now()
        where id = p_job_id;
    end if;

    for v_record_id in
        select candidate.transaction_record_id
        from (
            select linked_row.transaction_record_id, 0 as phase, 0 as seq
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id) linked_row
            union all
            select active_row.transaction_record_id,
                   case when exists (
                       select 1
                       from public.transaction_item income_item
                       where income_item.ledger_id = v_job.ledger_id
                         and income_item.transaction_record_id = active_row.transaction_record_id
                         and (
                             exists (
                                 select 1 from public.transaction_item_refund_link refund_link
                                 where refund_link.ledger_id = income_item.ledger_id
                                   and refund_link.refund_income_item_id = income_item.id
                             )
                             or exists (
                                 select 1 from public.transaction_item_reimbursement_link reimbursement_link
                                 where reimbursement_link.ledger_id = income_item.ledger_id
                                   and reimbursement_link.reimbursement_income_item_id = income_item.id
                             )
                         )
                   ) then 1 else 2 end,
                   active_row.seq
            from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        ) candidate
        order by candidate.phase, candidate.seq desc
        limit p_limit
    loop
        perform public.void_transaction(v_job.ledger_id, v_record_id);
    end loop;

    select (select count(*)::integer
            from public.import_job_active_records(p_job_id, v_job.ledger_id))
         + (select count(*)::integer
            from public.import_job_linked_income_records(p_job_id, v_job.ledger_id))
    into v_remaining;

    if v_remaining = 0 then
        update public.import_job
        set undone_at = now(), updated_at = now()
        where id = p_job_id;
    end if;
    return v_remaining;
end;
$$;

revoke all on function public.undo_import_job(uuid, integer) from public, anon;
grant execute on function public.undo_import_job(uuid, integer) to authenticated;

commit;
