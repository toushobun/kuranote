-- #1143 第一阶段：普通记录允许没有商家。
begin;

set local search_path = public, extensions;

select plan(3);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table no_merchant_ids (id uuid not null);

insert into no_merchant_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032',
    'expense',
    '2099-05-01 00:00:00+00',
    jsonb_build_array(jsonb_build_object(
        'amount', 100,
        'categoryId', '00000000-0000-4000-8000-000000005021'
    )),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000043'
    )),
    null,
    '#1143 无商家'
);

select is(
    (select merchant_id from public.transaction_record where id = (select id from no_merchant_ids)),
    null::uuid,
    '没有商家也能新建普通记录'
);

select lives_ok(
    $$
        select public.update_transaction(
            '00000000-0000-4000-8000-000000000032',
            (select id from no_merchant_ids),
            'expense',
            '2099-05-02 00:00:00+00',
            jsonb_build_array(jsonb_build_object(
                'amount', 120,
                'categoryId', '00000000-0000-4000-8000-000000005021'
            )),
            jsonb_build_array(jsonb_build_object(
                'accountId', '00000000-0000-4000-8000-000000000043'
            )),
            null,
            '#1143 无商家（改）'
        )
    $$,
    '编辑时仍可保持没有商家'
);

select is(
    (select note from public.transaction_record where id = (select id from no_merchant_ids)),
    '#1143 无商家（改）',
    '编辑结果已保存'
);

select * from finish();
rollback;
