-- #1271：首页账户余额排序用的各账户当月 / 上月使用笔数。
begin;

set local search_path = public, extensions;
select plan(6);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table usage_record_ids (id uuid not null, label text not null);

-- 当月：Debit 43 用了 2 笔；上月：Debit 44 用了 1 笔、Debit 43 用了 1 笔；区间外 1 笔不计。
insert into usage_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', at,
    jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005021')),
    jsonb_build_array(jsonb_build_object('accountId', account_id)),
    '00000000-0000-4000-8000-000000001001', '#1271 使用笔数'
), label
from (values
    ('2099-06-02 00:00:00+00'::timestamptz, '00000000-0000-4000-8000-000000000043'::uuid, 'current-1'),
    ('2099-06-03 00:00:00+00'::timestamptz, '00000000-0000-4000-8000-000000000043'::uuid, 'current-2'),
    ('2099-05-10 00:00:00+00'::timestamptz, '00000000-0000-4000-8000-000000000043'::uuid, 'previous-43'),
    ('2099-05-11 00:00:00+00'::timestamptz, '00000000-0000-4000-8000-000000000044'::uuid, 'previous-44'),
    ('2099-07-01 00:00:00+00'::timestamptz, '00000000-0000-4000-8000-000000000044'::uuid, 'next-month')
) as v(at, account_id, label);

-- 作废的记录不计。
select public.void_transaction(
    '00000000-0000-4000-8000-000000000032',
    (select id from usage_record_ids where label = 'current-2')
);
insert into usage_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-04 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005021')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '00000000-0000-4000-8000-000000001001', '#1271 使用笔数'
), 'current-3';

create temp table usage_counts as
select * from public.list_dashboard_account_usage_counts(
    '00000000-0000-4000-8000-000000000032',
    '2099-05-01 00:00:00+00', '2099-06-01 00:00:00+00', '2099-07-01 00:00:00+00'
);

select is(
    (select current_month_count from usage_counts where account_id = '00000000-0000-4000-8000-000000000043'),
    2, '当月使用笔数只计有效记录'
);
select is(
    (select previous_month_count from usage_counts where account_id = '00000000-0000-4000-8000-000000000043'),
    1, '同一账户分别统计上月笔数'
);
select is(
    (select row(current_month_count, previous_month_count)::text
     from usage_counts where account_id = '00000000-0000-4000-8000-000000000044'),
    '(0,1)', '区间外的记录不计'
);

select set_config(
    'request.jwt.claims',
    '{"sub":"12710000-0000-4000-8000-000000000099","role":"authenticated"}',
    true
);
select is(
    (select count(*)::integer from public.list_dashboard_account_usage_counts(
        '00000000-0000-4000-8000-000000000032',
        '2099-05-01 00:00:00+00', '2099-06-01 00:00:00+00', '2099-07-01 00:00:00+00'
    )),
    0, '非账本成员读不到使用笔数'
);

reset role;
select function_privs_are(
    'public', 'list_dashboard_account_usage_counts',
    array['uuid', 'timestamptz', 'timestamptz', 'timestamptz'], 'anon', '{}'::text[],
    '未登录角色不能调用'
);
select function_privs_are(
    'public', 'list_dashboard_account_usage_counts',
    array['uuid', 'timestamptz', 'timestamptz', 'timestamptz'], 'authenticated', array['EXECUTE'],
    '登录用户可以调用'
);

select * from finish();
rollback;
