-- #1417：记账明细备注随新增 / 修改保存，前后空白去掉，空白存 null。
begin;

set local search_path = public, extensions;
select plan(4);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table note_record on commit drop as
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-02-10 10:00:00+00',
    jsonb_build_array(
        jsonb_build_object(
            'amount', 598, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', '  牛すき焼き重 '
        ),
        jsonb_build_object(
            'amount', 5, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', '   '
        )
    ),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 603
    )),
    '00000000-0000-4000-8000-000000001001', '明细备注测试'
) as id;
grant select on note_record to authenticated;

select results_eq(
    $$select note from public.transaction_item
      where transaction_record_id = (select id from note_record)
      order by sort_order$$,
    $$values ('牛すき焼き重'::text), (null::text)$$,
    '新增时去掉前后空白，空白备注存 null'
);

create temp table first_item on commit drop as
select id from public.transaction_item
where transaction_record_id = (select id from note_record) and sort_order = 0;
grant select on first_item to authenticated;

select lives_ok(
    $$select public.update_transaction(
        '00000000-0000-4000-8000-000000000032', (select id from note_record),
        'expense', '2099-02-10 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object(
                'amount', 598, 'categoryId', '00000000-0000-4000-8000-000000005021',
                'id', (select id from first_item), 'note', 'オムライス弁当'
            ),
            jsonb_build_object(
                'amount', 5, 'categoryId', '00000000-0000-4000-8000-000000005021',
                'note', 'レジ袋'
            )
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 603
        )),
        '00000000-0000-4000-8000-000000001001', '明细备注测试'
    )$$,
    '修改时可以改备注、给新明细写备注'
);

select results_eq(
    $$select note from public.transaction_item
      where transaction_record_id = (select id from note_record)
      order by sort_order$$,
    $$values ('オムライス弁当'::text), ('レジ袋'::text)$$,
    '修改后保存新的明细备注'
);

select throws_ok(
    $$select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-02-11 10:00:00+00',
        jsonb_build_array(jsonb_build_object(
            'amount', 1, 'categoryId', '00000000-0000-4000-8000-000000005021',
            'note', repeat('あ', 1001)
        )),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 1
        )),
        '00000000-0000-4000-8000-000000001001', null
    )$$,
    '23514', null,
    '明细备注超过 1000 字时拒绝'
);

select * from finish();
rollback;
