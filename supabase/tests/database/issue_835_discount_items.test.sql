-- #835：系统分类「优惠抵扣」明细以正数写入、存成负数，统计记为负数支出；
-- 不能超过支出、不能被退款 / 报销、其他明细仍不能为负。
begin;

set local search_path = public, extensions;
select plan(10);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table discount_category on commit drop as
select id from public.category
where ledger_id = '00000000-0000-4000-8000-000000000032'
  and system_key = 'discount';

create temp table created_record (id uuid) on commit drop;

select is(
    (select count(*)::integer from discount_category),
    1,
    '账本有「优惠抵扣」系统分类'
);

select lives_ok(
    $$insert into created_record
      select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-01 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object('amount', 1000, 'categoryId', '00000000-0000-4000-8000-000000005021'),
            jsonb_build_object('amount', 200, 'categoryId', (select id from discount_category), 'note', '楽天ポイント')
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 800
        )),
        '00000000-0000-4000-8000-000000001001', null
      )$$,
    '新增时可以带「优惠抵扣」明细，付款为实付'
);

select is(
    (select amount from public.transaction_item
     where transaction_record_id = (select id from created_record)
       and category_id = (select id from discount_category)),
    -200::numeric,
    '「优惠抵扣」明细存成负数'
);

select is(
    (select row(business_net_amount, is_settled)::text
     from public.transaction_item_with_refund_and_manual_settlement
     where transaction_record_id = (select id from created_record)
       and category_id = (select id from discount_category)),
    row(-200.00::numeric(14,2), false)::text,
    '业务净额为负数，且不算已结清'
);

select is(
    (select expense from public.load_transaction_group_summaries_with_special_status(
        '00000000-0000-4000-8000-000000000032', 'category',
        '2099-06-01 00:00:00+00', '2099-06-02 00:00:00+00'
     ) where group_id = 'category:' || (select id from discount_category)::text),
    -200::numeric,
    '按分类统计时「优惠抵扣」是负数支出'
);

select lives_ok(
    $$select public.update_transaction(
        '00000000-0000-4000-8000-000000000032', (select id from created_record),
        'expense', '2099-06-01 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object('amount', 1000, 'categoryId', '00000000-0000-4000-8000-000000005021'),
            jsonb_build_object('amount', 300, 'categoryId', (select id from discount_category))
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 700
        )),
        '00000000-0000-4000-8000-000000001001', null
    )$$,
    '编辑时可以改「优惠抵扣」金额'
);

select throws_ok(
    $$select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-02 10:00:00+00',
        jsonb_build_array(
            jsonb_build_object('amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005021'),
            jsonb_build_object('amount', 200, 'categoryId', (select id from discount_category))
        ),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 0
        )),
        '00000000-0000-4000-8000-000000001001', null
    )$$,
    '22023', 'discount_exceeds_expense',
    '优惠抵扣不能超过支出'
);

select throws_ok(
    $$select public.create_transaction(
        '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-02 10:00:00+00',
        jsonb_build_array(jsonb_build_object(
            'amount', -100, 'categoryId', '00000000-0000-4000-8000-000000005021'
        )),
        jsonb_build_array(jsonb_build_object(
            'accountId', '00000000-0000-4000-8000-000000000041', 'amount', 100
        )),
        '00000000-0000-4000-8000-000000001001', null
    )$$,
    '22023', 'amount_invalid',
    '其他明细仍不能为负数'
);

reset role;

select throws_ok(
    $$insert into public.transaction_item_refund_link (
        ledger_id, refunded_item_id, refund_income_item_id, refund_amount
      ) values (
        '00000000-0000-4000-8000-000000000032',
        (select id from public.transaction_item
         where transaction_record_id = (select id from created_record)
           and category_id = (select id from discount_category)),
        (select id from public.transaction_item
         where transaction_record_id = (select id from created_record)
           and category_id = '00000000-0000-4000-8000-000000005021'),
        100
      )$$,
    '22023', 'refunded_item_invalid',
    '「优惠抵扣」明细不能作为退款的原支出'
);

select throws_ok(
    $$update public.transaction_item
      set special_status = 'pending_reimbursement'
      where transaction_record_id = (select id from created_record)
        and category_id = (select id from discount_category)$$,
    '22023', 'discount_item_invalid',
    '「优惠抵扣」明细不能设特殊状态'
);

select * from finish();
rollback;
