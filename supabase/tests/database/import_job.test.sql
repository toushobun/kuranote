begin;
set local search_path = public, extensions;
select no_plan();

-- 后台导入（#1242）：任务与执行单元只有发起人自己可见、可操作，且必须仍能在该账本记账；
-- 同一账本同时只有一个导入在进行；导入内容放在私有 bucket 的本人目录下。
create function pg_temp.id(p_n integer) returns uuid language sql immutable as $$
    select ('12420000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;
create function pg_temp.act(p_user uuid) returns void language sql as $$
    select set_config('request.jwt.claims',
        jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true);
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

-- 种子数据：用户 31 是账本 32 的所有者，用户 34 是成员；用户 9 不在账本里。
insert into auth.users (id, aud, role, email)
values (pg_temp.id(9), 'authenticated', 'authenticated', 'import-job-outsider@example.test');

select diag('表与 bucket 配置');
select ok((select relrowsecurity from pg_class where oid = 'public.import_job'::regclass), 'import_job 启用 RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.import_job_unit'::regclass), 'import_job_unit 启用 RLS');
select ok(not has_table_privilege('anon', 'public.import_job', 'select'), 'anon 不能读取导入任务');
select ok(not has_table_privilege('authenticated', 'public.import_job_unit', 'delete'), '执行单元不能直接删除');
select is((select public from storage.buckets where id = 'import-job-files'), false, '导入内容 bucket 为私有');
select is((select file_size_limit from storage.buckets where id = 'import-job-files'), 52428800::bigint, '单个文件上限 50MiB');

set local role authenticated;

select diag('任务：只有本人可见、可操作');
select pg_temp.act('00000000-0000-4000-8000-000000000031');
select is(pg_temp.err(format(
    'insert into public.import_job (id, ledger_id, created_by, source, file_name) values (%L, %L, %L, %L, %L)',
    pg_temp.id(1), '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', 'excel', 'a.xlsx')),
    'ok', '可以在自己能记账的账本建导入任务');
select is(pg_temp.err(format(
    'insert into public.import_job (ledger_id, created_by, source, file_name) values (%L, %L, %L, %L)',
    '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000034', 'excel', 'a.xlsx')),
    '42501', '不能替别人建任务');
select is(pg_temp.err(format(
    'insert into public.import_job (ledger_id, created_by, source, file_name) values (%L, %L, %L, %L)',
    '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000031', 'other', 'a.xlsx')),
    '23514', '来源只能是 excel 或 suishouji');
select is(pg_temp.err(format(
    'insert into public.import_job_unit (job_id, seq, unit) values (%L, 0, %L)',
    pg_temp.id(1), '{"kind":"transfer"}')),
    'ok', '可以写入自己任务的执行单元');

select pg_temp.act('00000000-0000-4000-8000-000000000034');
select is((select count(*)::integer from public.import_job), 0, '同账本的其他成员看不到别人的导入任务');
select is((select count(*)::integer from public.import_job_unit), 0, '也看不到别人的执行单元');
select is(pg_temp.affected(format(
    'update public.import_job set status = %L where id = %L', 'stopped', pg_temp.id(1))),
    0, '不能停止别人的导入');
select is(pg_temp.err(format(
    'insert into public.import_job_unit (job_id, seq, unit) values (%L, 1, %L)',
    pg_temp.id(1), '{"kind":"transfer"}')),
    '42501', '不能往别人的任务里写执行单元');

select pg_temp.act(pg_temp.id(9));
select is(pg_temp.err(format(
    'insert into public.import_job (ledger_id, created_by, source, file_name) values (%L, %L, %L, %L)',
    '00000000-0000-4000-8000-000000000032', pg_temp.id(9)::text, 'excel', 'a.xlsx')),
    '42501', '不在账本里的人不能建导入任务');

select diag('同一账本同时只有一个导入在进行');
select pg_temp.act('00000000-0000-4000-8000-000000000031');
update public.import_job set status = 'running' where id = pg_temp.id(1);
select pg_temp.act('00000000-0000-4000-8000-000000000034');
insert into public.import_job (id, ledger_id, created_by, source, file_name)
values (pg_temp.id(2), '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000034', 'suishouji', 'b.xlsx');
select is(pg_temp.err(format(
    'update public.import_job set status = %L where id = %L', 'running', pg_temp.id(2))),
    '23505', '账本已有导入在进行时不能再开始');
select pg_temp.act('00000000-0000-4000-8000-000000000031');
update public.import_job set status = 'completed' where id = pg_temp.id(1);
select pg_temp.act('00000000-0000-4000-8000-000000000034');
select is(pg_temp.err(format(
    'update public.import_job set status = %L where id = %L', 'running', pg_temp.id(2))),
    'ok', '前一个导入结束后可以开始');

select diag('重试失败的部分（失败单元改回待执行、任务回到进行中）');
select pg_temp.act('00000000-0000-4000-8000-000000000031');
update public.import_job_unit set status = 'failed', reason = '网络不稳定。', retryable = true, attempts = 2
where job_id = pg_temp.id(1) and seq = 0;
select is(pg_temp.affected(format(
    'update public.import_job_unit set status = %L, attempts = 0, reason = null, retryable = false where job_id = %L and status = %L',
    'pending', pg_temp.id(1), 'failed')),
    1, '发起人可以把失败单元改回待执行');
select is(pg_temp.err(format(
    'update public.import_job set status = %L where id = %L', 'running', pg_temp.id(1))),
    '23505', '账本上已有别的导入在进行时不能重试');

select diag('导入内容只能放在本人目录');
select pg_temp.act('00000000-0000-4000-8000-000000000031');
select is(pg_temp.err(format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'import-job-files', '00000000-0000-4000-8000-000000000031/' || pg_temp.id(1)::text || '/units.json')),
    'ok', '可以上传到自己的目录');
select is(pg_temp.err(format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'import-job-files', '00000000-0000-4000-8000-000000000034/' || pg_temp.id(2)::text || '/units.json')),
    '42501', '不能上传到别人的目录');
select pg_temp.act('00000000-0000-4000-8000-000000000034');
select is((select count(*)::integer from storage.objects where bucket_id = 'import-job-files'),
    0, '读不到别人上传的导入内容');

select * from finish();
rollback;
