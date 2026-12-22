-- #1270：后台上传的请求 ID 让同一次保存只写入一次。
begin;

set local search_path = public, extensions;
select plan(11);

create function pg_temp.with_request(p_request_id text)
returns void
language sql
as $$
    select set_config(
        'request.headers',
        json_build_object('x-client-request-id', p_request_id)::text,
        true
    );
$$;

create function pg_temp.create_expense()
returns uuid
language sql
as $$
    select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-01-10 10:00:00+00',
        jsonb_build_array(jsonb_build_object(
            'amount', 500, 'categoryId', '00000000-0000-4000-8000-000000005021'
        )),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 500
        )),
        '00000000-0000-4000-8000-000000001001', '后台上传测试'
    );
$$;

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

-- 没有请求头时照旧写入、不登记。
select isnt(pg_temp.create_expense(), null, '没有请求 ID 时照常新增');

select pg_temp.with_request('12700000-0000-4000-8000-000000000001');
create temp table created_record on commit drop as
select pg_temp.create_expense() as id;
grant select on created_record to authenticated;

select is(
    public.get_applied_client_request('12700000-0000-4000-8000-000000000001'),
    (select id from created_record),
    '新增后可以用请求 ID 查到写入的记录'
);

-- pgTAP 整个文件在同一事务里；把登记改成「其他事务写入」来模拟断网后重发。
reset role;
update public.client_request set transaction_id = transaction_id - 1
where request_id = '12700000-0000-4000-8000-000000000001';
set local role authenticated;

select throws_ok(
    $$select pg_temp.create_expense()$$,
    '23505', 'client_request_already_applied',
    '同一请求 ID 再次新增会整笔回滚'
);
select is(
    (select count(*)::int from public.transaction_record
     where ledger_id = '00000000-0000-4000-8000-000000000032'
       and note = '后台上传测试' and status = 'active'),
    2, '重发没有多出记录'
);

-- 修改：同一事务内的多次写入只登记一次；再次重发会被拒绝。
select pg_temp.with_request('12700000-0000-4000-8000-000000000002');
select lives_ok(
    $$select public.update_transaction(
        '00000000-0000-4000-8000-000000000032', (select id from created_record),
        'expense', '2099-01-11 10:00:00+00',
        jsonb_build_array(jsonb_build_object(
            'amount', 800, 'categoryId', '00000000-0000-4000-8000-000000005021'
        )),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 800
        )),
        '00000000-0000-4000-8000-000000001001', '后台上传测试'
    )$$,
    '修改带请求 ID 时正常保存'
);
select is(
    public.get_applied_client_request('12700000-0000-4000-8000-000000000002'),
    (select id from created_record),
    '修改后可以查到登记'
);

-- 删除同样登记。
select pg_temp.with_request('12700000-0000-4000-8000-000000000003');
select lives_ok(
    $$select public.void_transaction(
        '00000000-0000-4000-8000-000000000032', (select id from created_record)
    )$$,
    '删除带请求 ID 时正常删除'
);
select is(
    public.get_applied_client_request('12700000-0000-4000-8000-000000000003'),
    (select id from created_record),
    '删除后可以查到登记'
);

select is(
    public.get_applied_client_request('12700000-0000-4000-8000-000000000099'),
    null, '没写入过的请求 ID 查不到'
);

select pg_temp.with_request('not-a-uuid');
select throws_ok(
    $$select pg_temp.create_expense()$$,
    '22023', 'client_request_id_invalid',
    '请求 ID 格式不对时拒绝写入'
);

-- 别人查不到我的请求。
select set_config('request.headers', '{}', true);
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000034","role":"authenticated"}',
    true
);
select is(
    public.get_applied_client_request('12700000-0000-4000-8000-000000000001'),
    null, '只能查到自己发起的请求'
);

select * from finish();
rollback;
