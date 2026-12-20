-- 后台导入（#1242）第 3 步：导入记录、撤回这次导入、旧任务与上传文件的定时清理。
begin;

-- 撤回完成的时间；撤回后不能再重试或撤回。
alter table public.import_job add column undone_at timestamptz;

-- 本次导入仍有效的记录（用户之后删掉的不算）。
create function public.import_job_active_records(p_job_id uuid, p_ledger_id uuid)
returns table (transaction_record_id uuid, seq integer, updated_at timestamptz)
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select record_row.id, unit_row.seq, record_row.updated_at
    from public.import_job_unit unit_row
    join public.transaction_record record_row
      on record_row.id = unit_row.transaction_record_id
     and record_row.ledger_id = p_ledger_id
     and record_row.status = 'active'
    where unit_row.job_id = p_job_id
      and unit_row.status = 'succeeded';
$$;

revoke all on function public.import_job_active_records(uuid, uuid) from public, anon, authenticated;

-- 只有发起人、且仍能在该账本记账时可以查看或撤回。
create function public.require_own_import_job(p_job_id uuid)
returns public.import_job
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_job public.import_job;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;
    select * into v_job
    from public.import_job job_row
    where job_row.id = p_job_id
      and job_row.created_by = auth.uid()
    for update;
    if not found or not public.current_user_can_write_ledger(v_job.ledger_id) then
        raise exception 'import_job_not_found'
            using errcode = '22023', detail = 'import_job_not_found';
    end if;
    return v_job;
end;
$$;

revoke all on function public.require_own_import_job(uuid) from public, anon, authenticated;

-- 撤回确认弹窗：会删除的记录、照片，以及导入完成后又改过的笔数。
create function public.import_job_undo_summary(p_job_id uuid)
returns table (record_count integer, photo_count integer, edited_count integer)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_job public.import_job;
begin
    v_job := public.require_own_import_job(p_job_id);
    return query
    select
        count(*)::integer,
        coalesce(sum((
            select count(*)
            from public.transaction_attachment attachment_row
            where attachment_row.ledger_id = v_job.ledger_id
              and attachment_row.transaction_record_id = active_row.transaction_record_id
        )), 0)::integer,
        count(*) filter (
            where v_job.finished_at is not null
              and active_row.updated_at > v_job.finished_at
        )::integer
    from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row;
end;
$$;

revoke all on function public.import_job_undo_summary(uuid) from public, anon;
grant execute on function public.import_job_undo_summary(uuid) to authenticated;

-- 撤回这次导入：逐笔走 void_transaction（余额恢复、退款/报销关联解除），
-- 每次最多删 p_limit 笔，返回剩余笔数；全部删完时记下撤回时间。
-- 导入时新建的账户、商家、分类保留。
create function public.undo_import_job(p_job_id uuid, p_limit integer default 100)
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
    if p_limit is null or p_limit < 1 or p_limit > 500 then
        raise exception 'import_undo_limit_invalid'
            using errcode = '22023', detail = 'import_undo_limit_invalid';
    end if;

    -- 导入的支出后来被不是这次导入的退款/报销关联：要先删掉那笔退款/报销。
    if exists (
        select 1
        from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        join public.transaction_item target_item
          on target_item.ledger_id = v_job.ledger_id
         and target_item.transaction_record_id = active_row.transaction_record_id
        join (
            select refund_link.refunded_item_id as target_item_id,
                   refund_link.refund_income_item_id as income_item_id
            from public.transaction_item_refund_link refund_link
            where refund_link.ledger_id = v_job.ledger_id
            union all
            select reimbursement_link.target_expense_item_id,
                   reimbursement_link.reimbursement_income_item_id
            from public.transaction_item_reimbursement_link reimbursement_link
            where reimbursement_link.ledger_id = v_job.ledger_id
        ) link_row
          on link_row.target_item_id = target_item.id
        join public.transaction_item income_item
          on income_item.ledger_id = v_job.ledger_id
         and income_item.id = link_row.income_item_id
        where not exists (
            select 1
            from public.import_job_active_records(p_job_id, v_job.ledger_id) imported_row
            where imported_row.transaction_record_id = income_item.transaction_record_id
        )
    ) then
        raise exception 'import_undo_linked'
            using errcode = 'P0001', detail = 'import_undo_linked';
    end if;

    -- 已归档账户的记录不能删除（与删除单笔记录的口径一致）。
    if exists (
        select 1
        from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        join public.transaction_account_movement movement_row
          on movement_row.ledger_id = v_job.ledger_id
         and movement_row.transaction_record_id = active_row.transaction_record_id
        join public.account account_row
          on account_row.ledger_id = movement_row.ledger_id
         and account_row.id = movement_row.account_id
        where account_row.is_archived
    ) then
        raise exception 'import_undo_account_archived'
            using errcode = 'P0001', detail = 'import_undo_account_archived';
    end if;

    -- 先删退款/报销（解除关联），再删被关联的原支出与其他记录。
    for v_record_id in
        select active_row.transaction_record_id
        from public.import_job_active_records(p_job_id, v_job.ledger_id) active_row
        order by
            exists (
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
            ) desc,
            active_row.seq desc
        limit p_limit
    loop
        perform public.void_transaction(v_job.ledger_id, v_record_id);
    end loop;

    select count(*)::integer into v_remaining
    from public.import_job_active_records(p_job_id, v_job.ledger_id);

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

-- 定时清理：导入记录保留 30 天；没开始执行的任务（上传途中离开）保留 1 天。
-- 记录本身不受影响，只是不能再在导入记录里查看或撤回。
create function public.delete_expired_import_jobs(p_limit integer)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
    v_count integer;
begin
    with expired as (
        select job_row.id
        from public.import_job job_row
        where (job_row.status <> 'running' and job_row.created_at < now() - interval '30 days')
           or (job_row.status = 'preparing' and job_row.created_at < now() - interval '1 day')
        order by job_row.created_at
        limit p_limit
    )
    delete from public.import_job job_row
    using expired
    where job_row.id = expired.id;
    get diagnostics v_count = row_count;
    return v_count;
end;
$$;

revoke all on function public.delete_expired_import_jobs(integer) from public, anon, authenticated;
grant execute on function public.delete_expired_import_jobs(integer) to service_role;

-- 定时清理：任务已不存在的上传文件（清理掉的任务、上传途中离开后被丢弃的任务）。
-- Storage 对象只能经 Storage API 删除，这里只列出路径。
create function public.list_orphan_import_job_files(p_limit integer)
returns table (name text)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
    select object_row.name
    from storage.objects object_row
    where object_row.bucket_id = 'import-job-files'
      and object_row.created_at < now() - interval '1 hour'
      and not exists (
          select 1
          from public.import_job job_row
          where job_row.id::text = (storage.foldername(object_row.name))[2]
      )
    order by object_row.created_at
    limit p_limit;
$$;

revoke all on function public.list_orphan_import_job_files(integer) from public, anon, authenticated;
grant execute on function public.list_orphan_import_job_files(integer) to service_role;

commit;
