-- #1420：按明细备注（商品名）带出以前记过的分类，取最近一笔有效记录。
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
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-03-01 10:00:00+00',
    jsonb_build_array(
        jsonb_build_object(
            'amount', 150, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', '1420おにぎり'
        ),
        jsonb_build_object(
            'amount', 120, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', '1420お茶'
        )
    ),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 270
    )),
    '00000000-0000-4000-8000-000000001001', null
);
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-03-02 10:00:00+00',
    jsonb_build_array(jsonb_build_object(
        'amount', 150, 'categoryId', '00000000-0000-4000-8000-000000005022',
        'note', '1420おにぎり'
    )),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 150
    )),
    '00000000-0000-4000-8000-000000001001', null
);

select is(
    public.load_item_note_categories(
        '00000000-0000-4000-8000-000000000032',
        array['1420おにぎり', '1420お茶', '1420没记过']
    ),
    jsonb_build_array(
        jsonb_build_object('note', '1420おにぎり', 'categoryId', '00000000-0000-4000-8000-000000005022'),
        jsonb_build_object('note', '1420お茶', 'categoryId', '00000000-0000-4000-8000-000000005021')
    ),
    '每个商品名取最近一笔记录的分类，没记过的不返回'
);

select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000009999","role":"authenticated"}',
    true
);
select is(
    public.load_item_note_categories(
        '00000000-0000-4000-8000-000000000032', array['1420おにぎり']
    ),
    '[]'::jsonb,
    '不是账本成员时返回空'
);

reset role;
select ok(
    not has_function_privilege('anon', 'public.load_item_note_categories(uuid,text[])', 'execute'),
    'anon 不能调用'
);

select * from finish();
rollback;
