begin;
set local search_path = public, extensions;
select no_plan();

-- 后台导入（#1242）：撤回这次导入（余额恢复、分批删除、只有发起人可以撤回）与定时清理。
create function pg_temp.id(p_n integer) returns uuid language sql immutable as $$
    select ('12430000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;
create function pg_temp.act(p_user uuid) returns void language sql as $$
    select set_config('request.jwt.claims',
        jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- 用户 31 是账本 32 的所有者，用户 34 是成员。
select pg_temp.act('00000000-0000-4000-8000-000000000031');
set local role authenticated;

create temporary table undo_account as select public.create_account_with_holders(
    '00000000-0000-4000-8000-000000000032', '撤回测试', 'cash', 'JPY', 0, '{}'::uuid[]
) as id;
create temporary table undo_record (seq integer, id uuid);
insert into undo_record
select seq, public.create_balance_adjustment_transaction(
    '00000000-0000-4000-8000-000000000032', (select id from undo_account),
    seq * 100, '2020-01-02 03:04:05+09', '导入 ' || seq)
from generate_series(1, 3) seq;

insert into public.import_job (id, ledger_id, created_by, source, file_name, status, finished_at)
values (pg_temp.id(1), '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000000031', 'excel', 'a.xlsx', 'completed', now());
insert into public.import_job_unit (job_id, seq, unit, status, transaction_record_id)
select pg_temp.id(1), seq, '{"kind":"balanceAdjustment"}', 'succeeded', id from undo_record;
insert into public.import_job_unit (job_id, seq, unit, status, reason)
values (pg_temp.id(1), 9, '{"kind":"balanceAdjustment"}', 'failed', '账户不存在。');

reset role;
-- 导入完成后又改过的一笔（跳过自动更新 updated_at 的触发器）。
set local session_replication_role = replica;
update public.transaction_record set updated_at = now() + interval '1 minute'
where id = (select id from undo_record where seq = 2);
set local session_replication_role = origin;
set local role authenticated;

select is(
    (select row(record_count, photo_count, edited_count)::text
     from public.import_job_undo_summary(pg_temp.id(1))),
    '(3,0,1)', '确认弹窗：会删除 3 笔、没有照片、导入后改过 1 笔');
select is((select current_balance from public.account where id = (select id from undo_account)),
    600::numeric, '撤回前余额');

select pg_temp.act('00000000-0000-4000-8000-000000000034');
select throws_ok($$select public.undo_import_job('12430000-0000-4000-8000-000000000001')$$,
    '22023', 'import_job_not_found', '别人的导入不能撤回');
select throws_ok($$select * from public.import_job_undo_summary('12430000-0000-4000-8000-000000000001')$$,
    '22023', 'import_job_not_found', '也看不到别人导入的撤回内容');

select pg_temp.act('00000000-0000-4000-8000-000000000031');
select throws_ok($$select public.undo_import_job('12430000-0000-4000-8000-000000000001', 0)$$,
    '22023', 'import_undo_limit_invalid', '每次删除笔数必须为正');
select is(public.undo_import_job(pg_temp.id(1), 2), 1, '分批删除：返回剩余笔数');
select is((select undone_at from public.import_job where id = pg_temp.id(1)), null, '没删完时不记撤回时间');
select is(public.undo_import_job(pg_temp.id(1), 2), 0, '再次调用接着删完');
select is((select current_balance from public.account where id = (select id from undo_account)),
    0::numeric, '余额恢复到导入前');
reset role;
select is((select count(*)::integer from public.transaction_record
           where id in (select id from undo_record) and status = 'deleted'), 3, '本次导入的记录全部删除');
set local role authenticated;
select isnt((select undone_at from public.import_job where id = pg_temp.id(1)), null, '删完时记下撤回时间');
select is(public.undo_import_job(pg_temp.id(1)), 0, '已撤回的导入再撤回不做任何事');
select is((select account_row.is_archived from public.account account_row
           where account_row.id = (select id from undo_account)), false, '导入时新建的账户保留');

select diag('导入中不能撤回；用到已归档账户时不能撤回');
insert into public.import_job (id, ledger_id, created_by, source, file_name, status)
values (pg_temp.id(2), '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000000031', 'excel', 'b.xlsx', 'running');
select throws_ok($$select public.undo_import_job('12430000-0000-4000-8000-000000000002')$$,
    '22023', 'import_job_not_finished', '导入还没结束时不能撤回');
update public.import_job set status = 'stopped', finished_at = now() where id = pg_temp.id(2);
insert into public.import_job_unit (job_id, seq, unit, status, transaction_record_id)
values (pg_temp.id(2), 0, '{"kind":"balanceAdjustment"}', 'succeeded',
        public.create_balance_adjustment_transaction(
            '00000000-0000-4000-8000-000000000032', (select id from undo_account),
            50, '2020-01-02 03:04:05+09', null));
reset role;
update public.account set is_archived = true, archived_at = now() where id = (select id from undo_account);
set local role authenticated;
select throws_ok($$select public.undo_import_job('12430000-0000-4000-8000-000000000002')$$,
    'P0001', 'import_undo_account_archived', '用到已归档账户时提示先恢复账户');

select diag('定时清理只给 service_role');
select ok(not has_function_privilege('authenticated', 'public.delete_expired_import_jobs(integer)', 'execute'),
    '普通用户不能清理导入记录');
select ok(not has_function_privilege('authenticated', 'public.list_orphan_import_job_files(integer)', 'execute'),
    '普通用户不能列出上传文件');
reset role;

update public.import_job set created_at = now() - interval '31 days' where id = pg_temp.id(1);
insert into public.import_job (id, ledger_id, created_by, source, file_name, status, created_at)
values (pg_temp.id(3), '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000000031', 'excel', 'c.xlsx', 'preparing', now() - interval '2 days');
insert into storage.objects (bucket_id, name, created_at)
values ('import-job-files', '00000000-0000-4000-8000-000000000031/' || pg_temp.id(1)::text || '/units.json',
        now() - interval '31 days'),
       ('import-job-files', '00000000-0000-4000-8000-000000000031/' || pg_temp.id(2)::text || '/units.json',
        now() - interval '2 hours');

set local role service_role;
select is(public.delete_expired_import_jobs(100), 2, '删除超过 30 天的导入与上传途中丢下的任务');
select is(
    (select array_agg(name) from public.list_orphan_import_job_files(100)),
    array['00000000-0000-4000-8000-000000000031/' || pg_temp.id(1)::text || '/units.json'],
    '只列出任务已不存在的上传文件');
reset role;
select is((select count(*)::integer from public.import_job where id = pg_temp.id(2)), 1, '30 天内的导入保留');

select * from finish();
rollback;
