begin;
set local search_path = public, extensions;
select no_plan();

-- 临时备忘录：文字与文件只有本人可读写；文件上传完成只能经确认 RPC 标记。
create function pg_temp.uid(p_n integer) returns uuid language sql immutable as $$
    select ('12160000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;
create function pg_temp.fid(p_n integer) returns uuid language sql immutable as $$
    select ('12161000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;
create function pg_temp.act(p_n integer) returns void language sql as $$
    select set_config('request.jwt.claim.sub', case when p_n is null then '' else pg_temp.uid(p_n)::text end, true);
$$;
create function pg_temp.err(p_sql text) returns text language plpgsql as $$
begin
    execute p_sql;
    return 'ok';
exception when others then
    return sqlstate;
end;
$$;
create function pg_temp.affected(p_sql text) returns integer language plpgsql as $$
declare v_count integer;
begin
    execute p_sql;
    get diagnostics v_count = row_count;
    return v_count;
end;
$$;
create function pg_temp.file_status(p_id uuid) returns text language sql stable security definer as $$
    select status from public.temporary_memo_file where id = p_id;
$$;

insert into auth.users (id, aud, role, email)
select pg_temp.uid(n), 'authenticated', 'authenticated', format('memo-%s@example.test', n)
from generate_series(1, 2) n;

select diag('bucket 配置');
select is((select public from storage.buckets where id = 'temporary-memo-files'), false, '私有 bucket');
select is((select file_size_limit from storage.buckets where id = 'temporary-memo-files'), 52428800::bigint, '单个文件上限 50MiB');

select diag('商家备注上限恢复为 1000');
select ok(
    pg_get_constraintdef((select oid from pg_constraint where conname = 'merchant_note_check'))
        like '%<= 1000%',
    'merchant_note_check 为 1000');

select diag('文字：只有本人可读写，长度与商家备注相同');
-- 用户 2 已有备忘录（以 postgres 写入，绕过 RLS）。
insert into public.temporary_memo (user_id, content) values (pg_temp.uid(2), 'secret');
set local role authenticated;
select pg_temp.act(1);
select is(pg_temp.err(format(
    'insert into public.temporary_memo (user_id, content) values (%L, %L)', pg_temp.uid(1), repeat('x', 1000))),
    'ok', '可以写入自己的备忘录（1000 字）');
select is(pg_temp.err(format(
    'update public.temporary_memo set content = %L where user_id = %L', repeat('x', 1001), pg_temp.uid(1))),
    '23514', '超过 1000 字被拒绝');
select results_eq($$select content from public.temporary_memo$$, array[repeat('x', 1000)], '只能读到自己的备忘录');
select is(pg_temp.err(format(
    'insert into public.temporary_memo (user_id, content) values (%L, %L)', pg_temp.uid(2), 'evil')),
    '42501', '不能替别人写入');
select is(pg_temp.affected(format(
    'update public.temporary_memo set content = %L where user_id = %L', 'hacked', pg_temp.uid(2))),
    0, '不能修改别人的备忘录');

select diag('文件：登记、确认、删除');
select is(pg_temp.err(format(
    'insert into public.temporary_memo_file (id, user_id, file_name, content_type, byte_size, storage_path) values (%L, %L, %L, %L, %s, %L)',
    pg_temp.fid(1), pg_temp.uid(1), '资料.zip', 'application/zip', 1024, pg_temp.uid(1)::text || '/' || pg_temp.fid(1)::text)),
    'ok', '可以登记自己的待上传文件');
select is(pg_temp.err(format(
    'insert into public.temporary_memo_file (id, user_id, file_name, content_type, byte_size, storage_path, status) values (%L, %L, %L, %L, %s, %L, %L)',
    pg_temp.fid(2), pg_temp.uid(1), 'a.zip', 'application/zip', 1024, pg_temp.uid(1)::text || '/' || pg_temp.fid(2)::text, 'uploaded')),
    '42501', '不能直接登记为已上传');
select is(pg_temp.err(format(
    'insert into public.temporary_memo_file (id, user_id, file_name, content_type, byte_size, storage_path) values (%L, %L, %L, %L, %s, %L)',
    pg_temp.fid(3), pg_temp.uid(1), 'a.pdf', 'application/pdf', 1024, pg_temp.uid(1)::text || '/' || pg_temp.fid(3)::text)),
    '23514', '只允许 ZIP 与图片');
select is(pg_temp.err(format(
    'insert into public.temporary_memo_file (id, user_id, file_name, content_type, byte_size, storage_path) values (%L, %L, %L, %L, %s, %L)',
    pg_temp.fid(4), pg_temp.uid(1), 'a.zip', 'application/zip', 52428801, pg_temp.uid(1)::text || '/' || pg_temp.fid(4)::text)),
    '23514', '超过 50MiB 被拒绝');
select is(pg_temp.err(format(
    'insert into public.temporary_memo_file (id, user_id, file_name, content_type, byte_size, storage_path) values (%L, %L, %L, %L, %s, %L)',
    pg_temp.fid(5), pg_temp.uid(1), 'a.zip', 'application/zip', 1024, pg_temp.uid(2)::text || '/' || pg_temp.fid(5)::text)),
    '23514', '存储路径必须是自己的目录与文件 ID');
select is(pg_temp.err(format(
    'select public.confirm_temporary_memo_file_upload(%L)', pg_temp.fid(1))),
    '22023', '对象还没上传时不能确认');
select is(pg_temp.err(format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'temporary-memo-files', pg_temp.uid(1)::text || '/' || pg_temp.fid(1)::text)),
    'ok', '可以上传到自己的目录');
select is(pg_temp.err(format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'temporary-memo-files', pg_temp.uid(2)::text || '/evil')),
    '42501', '不能上传到别人的目录');
select is(pg_temp.err(format(
    'select public.confirm_temporary_memo_file_upload(%L)', pg_temp.fid(1))),
    'ok', '对象上传后可以确认');
select is(pg_temp.file_status(pg_temp.fid(1)), 'uploaded', '确认后标记为已上传');
select is(pg_temp.err(format(
    'update public.temporary_memo_file set status = %L where id = %L', 'pending', pg_temp.fid(1))),
    '42501', '不能直接修改文件行');

select pg_temp.act(2);
select is((select count(*) from public.temporary_memo_file), 0::bigint, '看不到别人的文件');
select is(pg_temp.err(format(
    'select public.confirm_temporary_memo_file_upload(%L)', pg_temp.fid(1))),
    '22023', '不能确认别人的文件');
select is(pg_temp.affected(format(
    'delete from public.temporary_memo_file where id = %L', pg_temp.fid(1))),
    0, '不能删除别人的文件');

select pg_temp.act(1);
select is(pg_temp.affected(format(
    'delete from public.temporary_memo_file where id = %L', pg_temp.fid(1))),
    1, '可以删除自己的文件');
reset role;

select diag('未登录');
set local role anon;
select pg_temp.act(null);
select is(pg_temp.err('select count(*) from public.temporary_memo'), '42501', '未登录不能读取备忘录');
reset role;

select * from finish();
rollback;
