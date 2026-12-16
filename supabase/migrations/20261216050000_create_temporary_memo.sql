-- 临时备忘录：每个用户一段文字（上限与商家备注相同，1000 字符）
-- 和若干 ZIP / 图片文件（单个 50MiB 以内），与账本数据无关，只有本人可见。
begin;

create table public.temporary_memo (
    user_id uuid primary key references public.app_user(id) on delete cascade,
    content text not null check (length(content) <= 1000),
    updated_at timestamptz not null default now()
);

alter table public.temporary_memo enable row level security;
revoke all on public.temporary_memo from public, anon, authenticated, service_role;
grant select, insert, update on public.temporary_memo to authenticated;

create policy temporary_memo_select_own
    on public.temporary_memo
    for select
    to authenticated
    using (user_id = (select auth.uid()));

create policy temporary_memo_insert_own
    on public.temporary_memo
    for insert
    to authenticated
    with check (user_id = (select auth.uid()));

create policy temporary_memo_update_own
    on public.temporary_memo
    for update
    to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

-- 私有 bucket；对象路径固定为 <user_id>/<file_id>，原文件名只存在表里。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'temporary-memo-files',
    'temporary-memo-files',
    false,
    52428800,
    array[
        'application/zip',
        'application/x-zip-compressed',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/heic',
        'image/heif'
    ]
)
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 签发上传 URL、签发下载 URL 和删除对象都用当前用户的 Client，只能碰自己的目录。
create policy temporary_memo_files_select_own_folder
    on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'temporary-memo-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

create policy temporary_memo_files_insert_own_folder
    on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'temporary-memo-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

create policy temporary_memo_files_delete_own_folder
    on storage.objects
    for delete
    to authenticated
    using (
        bucket_id = 'temporary-memo-files'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );

create table public.temporary_memo_file (
    id uuid primary key default extensions.gen_random_uuid(),
    user_id uuid not null references public.app_user(id) on delete cascade,
    file_name text not null check (length(file_name) between 1 and 255),
    content_type text not null check (content_type in (
        'application/zip',
        'application/x-zip-compressed',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/heic',
        'image/heif'
    )),
    byte_size bigint not null check (byte_size between 1 and 52428800),
    status text not null default 'pending' check (status in ('pending', 'uploaded')),
    storage_path text not null unique,
    created_at timestamptz not null default now(),
    constraint temporary_memo_file_path_matches_id
        check (storage_path = user_id::text || '/' || id::text)
);

create index temporary_memo_file_user_created_idx
    on public.temporary_memo_file(user_id, created_at, id);

alter table public.temporary_memo_file enable row level security;
revoke all on public.temporary_memo_file from public, anon, authenticated, service_role;
-- 不授予 update：上传完成只能经确认 RPC 标记。
grant select, insert, delete on public.temporary_memo_file to authenticated;

create policy temporary_memo_file_select_own
    on public.temporary_memo_file
    for select
    to authenticated
    using (user_id = (select auth.uid()));

create policy temporary_memo_file_insert_own_pending
    on public.temporary_memo_file
    for insert
    to authenticated
    with check (user_id = (select auth.uid()) and status = 'pending');

create policy temporary_memo_file_delete_own
    on public.temporary_memo_file
    for delete
    to authenticated
    using (user_id = (select auth.uid()));

-- 数据库自身确认对象已上传后才标记完成，不信任客户端的「已上传」。
create function public.confirm_temporary_memo_file_upload(p_file_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    if auth.uid() is null then
        raise exception 'not_authenticated'
            using errcode = '28000', detail = 'not_authenticated';
    end if;
    update public.temporary_memo_file f
    set status = 'uploaded'
    where f.id = p_file_id
      and f.user_id = auth.uid()
      and f.status = 'pending'
      and exists (
          select 1 from storage.objects obj
          where obj.bucket_id = 'temporary-memo-files'
            and obj.name = f.storage_path
      );
    if not found then
        raise exception 'temporary_memo_file_invalid'
            using errcode = '22023', detail = 'temporary_memo_file_invalid';
    end if;
end;
$$;
revoke all on function public.confirm_temporary_memo_file_upload(uuid)
    from public, anon, authenticated, service_role;
grant execute on function public.confirm_temporary_memo_file_upload(uuid)
    to authenticated;

commit;
