-- 后台导入（#1242）：浏览器把整理好的导入内容（units.json）和压缩后的照片上传到私有
-- bucket，服务端按导入任务逐批执行并记录进度。离开页面、切到其他 App 不影响导入。
begin;

create table public.import_job (
    id uuid primary key default extensions.gen_random_uuid(),
    ledger_id uuid not null references public.ledger(id) on delete cascade,
    created_by uuid not null references public.app_user(id) on delete cascade,
    source text not null check (source in ('excel', 'suishouji')),
    file_name text not null check (length(file_name) between 1 and 255),
    status text not null default 'preparing'
        check (status in ('preparing', 'running', 'completed', 'stopped')),
    -- 持有人映射：首批执行后换成已解析的映射（新建的待邀请成员只建一次）。
    holder_mapping jsonb not null default '{}'::jsonb,
    -- 被退款/报销引用的支出明细：原文件行号 → 明细 ID，跨批次关联用。
    expense_item_ids jsonb not null default '{}'::jsonb,
    time_zone_offset_minutes integer not null default 0
        check (time_zone_offset_minutes between -840 and 840),
    photo_chunk_count integer not null default 0 check (photo_chunk_count between 0 and 100),
    photo_total integer not null default 0 check (photo_total >= 0),
    photo_done_count integer not null default 0 check (photo_done_count >= 0),
    total_count integer not null default 0 check (total_count >= 0),
    success_count integer not null default 0 check (success_count >= 0),
    failure_count integer not null default 0 check (failure_count >= 0),
    holder_missing_count integer not null default 0 check (holder_missing_count >= 0),
    created_placeholder_count integer not null default 0 check (created_placeholder_count >= 0),
    -- 执行租约：同一任务同时只有一个执行者；过期后可由下一次请求接手。
    lease_until timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    finished_at timestamptz
);

-- 同一账本同时只允许一个导入在进行。
create unique index import_job_one_running_per_ledger
    on public.import_job(ledger_id)
    where status = 'running';

create index import_job_ledger_created_idx
    on public.import_job(ledger_id, created_at desc, id);

create table public.import_job_unit (
    job_id uuid not null references public.import_job(id) on delete cascade,
    seq integer not null check (seq >= 0),
    unit jsonb not null,
    -- 照片在 photos-<chunk>.bin 中的位置：[{chunk, full:[offset,length], thumbnail:[offset,length], width, height}]
    photos jsonb not null default '[]'::jsonb,
    -- 浏览器压缩照片失败：不创建记录，直接记为失败。
    photo_failed boolean not null default false,
    -- 随手记导入：转换后的行对应原文件的表名与行号，显示失败原因用。
    row_origins jsonb,
    status text not null default 'pending'
        check (status in ('pending', 'succeeded', 'failed')),
    reason text check (reason is null or length(reason) <= 1000),
    warning text check (warning is null or length(warning) <= 1000),
    transaction_record_id uuid references public.transaction_record(id) on delete set null,
    attempts integer not null default 0 check (attempts >= 0),
    primary key (job_id, seq)
);

create index import_job_unit_status_idx
    on public.import_job_unit(job_id, status, seq);

alter table public.import_job enable row level security;
alter table public.import_job_unit enable row level security;
revoke all on public.import_job from public, anon, authenticated, service_role;
revoke all on public.import_job_unit from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.import_job to authenticated;
grant select, insert, update on public.import_job_unit to authenticated;

-- 导入任务只有发起人自己可见、可操作，且必须仍能在该账本记账。
create policy import_job_own_writable_ledger
    on public.import_job
    for all
    to authenticated
    using (
        created_by = (select auth.uid())
        and public.current_user_can_write_ledger(ledger_id)
    )
    with check (
        created_by = (select auth.uid())
        and public.current_user_can_write_ledger(ledger_id)
    );

create policy import_job_unit_own_job
    on public.import_job_unit
    for all
    to authenticated
    using (
        exists (
            select 1 from public.import_job job
            where job.id = import_job_unit.job_id
              and job.created_by = (select auth.uid())
              and public.current_user_can_write_ledger(job.ledger_id)
        )
    )
    with check (
        exists (
            select 1 from public.import_job job
            where job.id = import_job_unit.job_id
              and job.created_by = (select auth.uid())
              and public.current_user_can_write_ledger(job.ledger_id)
        )
    );

-- 私有 bucket；对象路径固定为 <user_id>/<job_id>/<文件名>。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'import-job-files',
    'import-job-files',
    false,
    52428800,
    array['application/json', 'application/octet-stream']
)
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy import_job_files_select_own_folder
    on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'import-job-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

create policy import_job_files_insert_own_folder
    on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'import-job-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

create policy import_job_files_delete_own_folder
    on storage.objects
    for delete
    to authenticated
    using (
        bucket_id = 'import-job-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

commit;
