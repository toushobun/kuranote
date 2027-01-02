-- #1470：带系统分类「税费」（大分类）明细的记录可以新增、编辑；其他大分类仍不行。
begin;

set local search_path = public, extensions;
select plan(4);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table tax_category on commit drop as
select id from public.category
where ledger_id = '00000000-0000-4000-8000-000000000032'
  and system_key = 'consumption_tax';

create temp table created_record (id uuid) on commit drop;

select lives_ok(
    $$insert into created_record
      select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-05-01 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object('amount', 1000, 'categoryId', '00000000-0000-4000-8000-000000005021'),
            jsonb_build_object('amount', 80, 'categoryId', (select id from tax_category))
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 1080
        )),
        '00000000-0000-4000-8000-000000001001', null
      )$$,
    '新增时可以带「税费」明细'
);

select lives_ok(
    $$select public.update_transaction(
        '00000000-0000-4000-8000-000000000032', (select id from created_record),
        'expense', '2099-05-01 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object('amount', 1000, 'categoryId', '00000000-0000-4000-8000-000000005021'),
            jsonb_build_object('amount', 100, 'categoryId', (select id from tax_category))
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 1100
        )),
        '00000000-0000-4000-8000-000000001001', null
    )$$,
    '编辑时可以带「税费」明细'
);

select is(
    (select amount from public.transaction_item
     where transaction_record_id = (select id from created_record)
       and category_id = (select id from tax_category)),
    100::numeric,
    '「税费」明细金额已更新'
);

select throws_ok(
    $$select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-05-02 10:00:00+00',
        jsonb_build_array(jsonb_build_object(
            'amount', 50,
            'categoryId', (select id from public.category
                           where ledger_id = '00000000-0000-4000-8000-000000000032'
                             and system_key = 'system_expense')
        )),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 50
        )),
        null, null
    )$$,
    '22023', 'category_invalid',
    '大分类「系统分类」本身不能用在明细（#835 追加）'
);

select * from finish();
rollback;
