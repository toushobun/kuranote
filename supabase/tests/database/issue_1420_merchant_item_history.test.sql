-- #1420：拍照记账读商家最近的明细（备注、分类），新的在前；非账本成员返回空。
begin;

set local search_path = public, extensions;
select plan(3);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-04-01 10:00:00+00',
    jsonb_build_array(
        jsonb_build_object(
            'amount', 150, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', '1420商家明细A'
        ),
        jsonb_build_object(
            'amount', 120, 'categoryId', '00000000-0000-4000-8000-000000005022'
        )
    ),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 270
    )),
    '00000000-0000-4000-8000-000000001001', null
);
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-04-02 10:00:00+00',
    jsonb_build_array(jsonb_build_object(
        'amount', 300, 'categoryId', '00000000-0000-4000-8000-000000005022',
        'note', '1420商家明细B'
    )),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 300
    )),
    '00000000-0000-4000-8000-000000001001', null
);

select results_eq(
    $$select note, category_id from public.load_merchant_item_history(
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000001001', 3
    )$$,
    $$values
        ('1420商家明细B'::text, '00000000-0000-4000-8000-000000005022'::uuid),
        ('1420商家明细A'::text, '00000000-0000-4000-8000-000000005021'::uuid),
        (null::text, '00000000-0000-4000-8000-000000005022'::uuid)$$,
    '按记账时间新的在前，同一笔按明细顺序，上限生效'
);

select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000009999","role":"authenticated"}',
    true
);
select is_empty(
    $$select * from public.load_merchant_item_history(
        '00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000001001', 10
    )$$,
    '不是账本成员时返回空'
);

reset role;
select ok(
    not has_function_privilege('anon', 'public.load_merchant_item_history(uuid,uuid,integer)', 'execute'),
    'anon 不能调用'
);

select * from finish();
rollback;
