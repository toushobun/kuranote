begin;

set local search_path = public, extensions;

select plan(17);

update public.ledger
set transaction_item_special_status_enabled = true
where id = '00000000-0000-4000-8000-000000000032';

-- 1：原支出（零食 100）；2：退款记录（退款 30 关联 1 的明细）。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    title, created_by, updated_by
)
select
    ('12270000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid,
    base.ledger_id,
    'normal',
    'active',
    '2091-02-01 00:00:00+00'::timestamptz + seq * interval '1 minute',
    base.merchant_id,
    'Issue 1227 ' || seq,
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
from public.transaction_record base
cross join generate_series(1, 2) seq
where base.id = '00000000-0000-4000-8000-000000009001';

select tests.insert_normal_transaction_items(jsonb_build_array(
    jsonb_build_object(
        'id', '12271000-0000-4000-8000-000000000001',
        'ledger_id', '00000000-0000-4000-8000-000000000032',
        'transaction_record_id', '12270000-0000-4000-8000-000000000001',
        'account_id', '00000000-0000-4000-8000-000000000043',
        'category_id', '00000000-0000-4000-8000-000000005025',
        'amount', 100,
        'sort_order', 0,
        'created_by', '00000000-0000-4000-8000-000000000031',
        'updated_by', '00000000-0000-4000-8000-000000000031'
    ),
    jsonb_build_object(
        'id', '12271000-0000-4000-8000-000000000002',
        'ledger_id', '00000000-0000-4000-8000-000000000032',
        'transaction_record_id', '12270000-0000-4000-8000-000000000002',
        'account_id', '00000000-0000-4000-8000-000000000043',
        'category_id', (
            select id from public.category
            where ledger_id = '00000000-0000-4000-8000-000000000032'
              and system_key = 'refund'
        ),
        'amount', 30,
        'sort_order', 0,
        'created_by', '00000000-0000-4000-8000-000000000031',
        'updated_by', '00000000-0000-4000-8000-000000000031'
    )
));

select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12271000-0000-4000-8000-000000000002',
    jsonb_build_object('refundedItemId', '12271000-0000-4000-8000-000000000001'),
    '00000000-0000-4000-8000-000000000031'
);

-- 退款记录的「保存修改」：关联明细不变，只提交未关联明细整组。
create function pg_temp.save_refund_record_siblings(p_sibling_items jsonb)
returns void
language sql
as $fn$
    select public.update_linked_transaction_edit(
        '00000000-0000-4000-8000-000000000032',
        '12270000-0000-4000-8000-000000000002',
        (select transaction_at from public.transaction_record where id = '12270000-0000-4000-8000-000000000002'),
        (select merchant_id from public.transaction_record where id = '12270000-0000-4000-8000-000000000002'),
        null,
        '[]'::jsonb,
        tests.current_transaction_payments('12270000-0000-4000-8000-000000000002'),
        null,
        p_sibling_items
    );
$fn$;

create function pg_temp.record_items()
returns table (category_id uuid, amount numeric, sort_order integer)
language sql
as $fn$
    select ti.category_id, ti.amount, ti.sort_order
    from public.transaction_item ti
    where ti.transaction_record_id = '12270000-0000-4000-8000-000000000002'
    order by ti.sort_order, ti.amount;
$fn$;

select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);
set local role authenticated;

select ok(
    has_function_privilege('authenticated', 'public.update_linked_transaction_edit(uuid,uuid,timestamptz,uuid,text,jsonb,jsonb,timestamptz,jsonb)', 'execute')
    and has_function_privilege('authenticated', 'public.update_linked_transaction_edit(uuid,uuid,timestamptz,uuid,text,jsonb,jsonb,timestamptz,uuid[],jsonb)', 'execute'),
    '关联编辑 RPC（含照片同步入口）接受未关联明细参数'
);

-- 新增一条普通支出明细（排在退款之后）。
select lives_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(jsonb_build_object(
        'id', null, 'amount', 9500, 'categoryId', '00000000-0000-4000-8000-000000005025',
        'specialStatus', null, 'sortOrder', 1
    )))$$,
    '含退款关联的记录可以新增普通明细'
);
select results_eq(
    'select * from pg_temp.record_items()',
    $$values
        ((select id from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'), 30::numeric, 0),
        ('00000000-0000-4000-8000-000000005025'::uuid, 9500::numeric, 1)$$,
    '新增明细写入且退款明细保持不变'
);
select is(
    (select refunded_item_id from public.transaction_item_refund_link where refund_income_item_id = '12271000-0000-4000-8000-000000000002'),
    '12271000-0000-4000-8000-000000000001'::uuid,
    '退款关联保持不变'
);
reset role;
select is(
    public.calculate_transaction_item_remaining_offset_amount('00000000-0000-4000-8000-000000000032', '12271000-0000-4000-8000-000000000001'),
    70::numeric,
    '原支出的剩余可退金额不受影响'
);
set local role authenticated;
select is(
    (select amount from public.transaction_payment where transaction_record_id = '12270000-0000-4000-8000-000000000002'),
    9470::numeric,
    '单账户付款金额按新明细重新推导'
);

-- 修改刚加的普通明细金额。
select lives_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(jsonb_build_object(
        'id', (select id from public.transaction_item where transaction_record_id = '12270000-0000-4000-8000-000000000002' and amount = 9500),
        'amount', 8000, 'categoryId', '00000000-0000-4000-8000-000000005025',
        'specialStatus', null, 'sortOrder', 1
    )))$$,
    '含退款关联的记录可以修改普通明细'
);
select is(
    (select amount from public.transaction_item where transaction_record_id = '12270000-0000-4000-8000-000000000002' and category_id = '00000000-0000-4000-8000-000000005025'),
    8000::numeric,
    '普通明细金额已更新'
);

-- 关联明细不能混进未关联明细组。
select throws_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(jsonb_build_object(
        'id', '12271000-0000-4000-8000-000000000002',
        'amount', 30, 'categoryId', (select category_id from public.transaction_item where id = '12271000-0000-4000-8000-000000000002'),
        'specialStatus', null, 'sortOrder', 0
    )))$$,
    '22023',
    'linked_edit_items_invalid',
    '关联明细不能经未关联明细参数修改'
);
select throws_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(jsonb_build_object(
        'id', '12271000-0000-4000-8000-000000000001',
        'amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005025',
        'specialStatus', null, 'sortOrder', 1
    )))$$,
    '22023',
    'linked_edit_items_invalid',
    '其他记录的明细不能经未关联明细参数修改'
);
select throws_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(jsonb_build_object(
        'id', null, 'amount', 10, 'categoryId', '00000000-0000-4000-8000-000000005025',
        'specialStatus', 'reimbursed', 'sortOrder', 1
    )))$$,
    '22023',
    'special_status_invalid',
    '未关联明细不能直接写入派生的结清状态'
);

-- 新增的明细也可以带退款关联（与普通记录新增明细相同）。
select lives_ok(
    $$select pg_temp.save_refund_record_siblings(jsonb_build_array(
        jsonb_build_object(
            'id', (select id from public.transaction_item where transaction_record_id = '12270000-0000-4000-8000-000000000002' and amount = 8000),
            'amount', 8000, 'categoryId', '00000000-0000-4000-8000-000000005025',
            'specialStatus', null, 'sortOrder', 1
        ),
        jsonb_build_object(
            'id', null, 'amount', 20,
            'categoryId', (select id from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),
            'specialStatus', null, 'sortOrder', 2,
            'refundedItemId', '12271000-0000-4000-8000-000000000001'
        )
    ))$$,
    '新增明细可以同时建立退款关联'
);
reset role;
select is(
    public.calculate_transaction_item_remaining_offset_amount('00000000-0000-4000-8000-000000000032', '12271000-0000-4000-8000-000000000001'),
    50::numeric,
    '新退款抵消原支出'
);
set local role authenticated;

-- 未关联明细组为空：删除普通明细，关联明细保留。
select lives_ok(
    $$select pg_temp.save_refund_record_siblings('[]'::jsonb)$$,
    '含退款关联的记录可以删除普通明细'
);
select is(
    (select count(*) from public.transaction_item where transaction_record_id = '12270000-0000-4000-8000-000000000002'),
    2::bigint,
    '只删除普通明细，两条退款明细保留'
);

-- 不提交未关联明细时不改动明细。
select lives_ok(
    $$select pg_temp.save_refund_record_siblings(null)$$,
    '未关联明细参数为 null 时照常保存'
);
select is(
    (select count(*) from public.transaction_item where transaction_record_id = '12270000-0000-4000-8000-000000000002'),
    2::bigint,
    '未关联明细参数为 null 时明细不变'
);

select * from finish();
rollback;
