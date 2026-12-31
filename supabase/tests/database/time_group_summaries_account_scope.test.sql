-- 明细页按账户 / 持有人筛选 + 时间分组由分组汇总函数汇总（原来在服务端逐批读明细，很慢）。
-- 口径与 TS 汇总（transactionGroupBuilder）一致：共同支付 / 持有人维度取账户集合的实际收付，
-- 其余记录按命中明细的记录级净额；转账只计账户集合内转出账户的手续费。
-- 数据与 split_payment_group_summaries 相同：医院 12 万（我 5 万、妻子 7 万），购物 1000（我）退款 300（妻子）。
begin;

set local search_path = public, extensions;

select plan(9);

insert into public.ledger (
    id, name, base_currency, owner_user_id, created_by, updated_by,
    transaction_item_special_status_enabled, multi_account_payment_enabled
)
values (
    '91500000-0000-4000-8000-000000000001', '时间分组账户筛选测试', 'JPY',
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031',
    true,
    true
);

insert into public.ledger_member (ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (
    '91500000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000031',
    'owner', 'active', now(),
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
);

insert into public.account (id, ledger_id, name, type, currency, initial_balance, created_by, updated_by)
values
    ('91510000-0000-4000-8000-000000000001', '91500000-0000-4000-8000-000000000001', '我的账户', 'bank', 'JPY', 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('91510000-0000-4000-8000-000000000002', '91500000-0000-4000-8000-000000000001', '妻子账户', 'bank', 'JPY', 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

insert into public.category (id, ledger_id, parent_id, type, name)
values
    ('91520000-0000-4000-8000-000000000001', '91500000-0000-4000-8000-000000000001', null, 'expense', '医疗'),
    ('91520000-0000-4000-8000-000000000004', '91500000-0000-4000-8000-000000000001', null, 'expense', '购物');

select public.initialize_ledger_system_categories(
    '91500000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000031'
);
insert into public.category (id, ledger_id, parent_id, type, name)
values
    ('91520000-0000-4000-8000-000000000002', '91500000-0000-4000-8000-000000000001',
     '91520000-0000-4000-8000-000000000001', 'expense', '治疗费'),
    ('91520000-0000-4000-8000-000000000003', '91500000-0000-4000-8000-000000000001',
     '91520000-0000-4000-8000-000000000001', 'expense', '住院费');

insert into public.merchant (id, ledger_id, name, created_by, updated_by)
values
    ('91530000-0000-4000-8000-000000000001', '91500000-0000-4000-8000-000000000001', '妇产科医院',
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('91530000-0000-4000-8000-000000000002', '91500000-0000-4000-8000-000000000001', '商店',
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, note, created_by, updated_by
)
values
    -- 单账户支出 1000，之后退款 300 到妻子账户
    ('91540000-0000-4000-8000-000000000002', '91500000-0000-4000-8000-000000000001', 'normal', 'active',
     '2099-03-11 10:00:00+00', '91530000-0000-4000-8000-000000000002', '购物', null,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('91540000-0000-4000-8000-000000000003', '91500000-0000-4000-8000-000000000001', 'normal', 'active',
     '2099-03-12 10:00:00+00', '91530000-0000-4000-8000-000000000002', '退款', null,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

select tests.insert_normal_transaction_items(jsonb_build_array(
    jsonb_build_object(
        'id', '91550000-0000-4000-8000-000000000003',
        'ledger_id', '91500000-0000-4000-8000-000000000001',
        'transaction_record_id', '91540000-0000-4000-8000-000000000002',
        'account_id', '91510000-0000-4000-8000-000000000001',
        'category_id', '91520000-0000-4000-8000-000000000004',
        'amount', 1000,
        'created_by', '00000000-0000-4000-8000-000000000031'
    ),
    jsonb_build_object(
        'id', '91550000-0000-4000-8000-000000000004',
        'ledger_id', '91500000-0000-4000-8000-000000000001',
        'transaction_record_id', '91540000-0000-4000-8000-000000000003',
        'account_id', '91510000-0000-4000-8000-000000000002',
        'category_id', (select id from public.category where ledger_id = '91500000-0000-4000-8000-000000000001' and system_key = 'refund'),
        'amount', 300,
        'created_by', '00000000-0000-4000-8000-000000000031'
    )
));

-- 医院 12 万（多账户），以记账人身份经正式 RPC 写入。
set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

select public.create_transaction(
    '91500000-0000-4000-8000-000000000001',
    'expense',
    '2099-03-10 10:00:00+00',
    jsonb_build_array(
        jsonb_build_object('amount', 40000, 'categoryId', '91520000-0000-4000-8000-000000000002'),
        jsonb_build_object('amount', 80000, 'categoryId', '91520000-0000-4000-8000-000000000003')
    ),
    jsonb_build_array(
        jsonb_build_object('accountId', '91510000-0000-4000-8000-000000000001', 'amount', 50000),
        jsonb_build_object('accountId', '91510000-0000-4000-8000-000000000002', 'amount', 70000)
    ),
    '91530000-0000-4000-8000-000000000001',
    '医院'
);

reset role;

select public.apply_transaction_item_links(
    '91500000-0000-4000-8000-000000000001',
    '91550000-0000-4000-8000-000000000004',
    jsonb_build_object('refundedItemId', '91550000-0000-4000-8000-000000000003'),
    '00000000-0000-4000-8000-000000000031'
);


-- 我付 220 手续费，从我的账户转 1 万到妻子账户。
set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);
select public.create_transfer_transaction(
    p_ledger_id => '91500000-0000-4000-8000-000000000001',
    p_transaction_at => '2099-04-01 10:00:00+00',
    p_amount => 10000,
    p_from_account_id => '91510000-0000-4000-8000-000000000001',
    p_to_account_id => '91510000-0000-4000-8000-000000000002',
    p_fee_amount => 220
);
reset role;

insert into public.account_holder (ledger_id, account_id, user_id)
values (
    '91500000-0000-4000-8000-000000000001',
    '91510000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000031'
);

create function pg_temp.month_summaries(
    p_account_id uuid default null,
    p_holder_id text default null,
    p_category_id uuid default null,
    p_record_type text default 'all'
)
returns table (
    group_key text,
    income numeric,
    expense numeric,
    transaction_count integer,
    shared_count integer
)
language sql
as $$
    select s.group_key, s.income, s.expense, s.transaction_count, s.shared_payment_record_count
    from public.load_transaction_group_summaries_with_special_status(
        p_ledger_id => '91500000-0000-4000-8000-000000000001',
        p_group_by => 'month',
        p_account_id => p_account_id,
        p_holder_id => p_holder_id,
        p_category_id => p_category_id,
        p_record_type => p_record_type,
        p_limit => 100
    ) s
    order by s.group_key;
$$;

set local role authenticated;

select results_eq(
    $$select group_key, income, expense, transaction_count from pg_temp.month_summaries()$$,
    $$values ('2099-03', 0::numeric, 120700::numeric, 3), ('2099-04', 0::numeric, 220::numeric, 1)$$,
    '无筛选：医院整笔 12 万 + 购物抵掉退款后 700；转账计手续费'
);
select results_eq(
    $$select group_key, income, expense, transaction_count, shared_count
      from pg_temp.month_summaries('91510000-0000-4000-8000-000000000001')$$,
    $$values ('2099-03', 0::numeric, 50700::numeric, 2, 1), ('2099-04', 0::numeric, 220::numeric, 1, 0)$$,
    '筛选我的账户：医院只计我的份额 5 万，购物（单账户）按记录净额 700；手续费由我的账户转出'
);
select results_eq(
    $$select group_key, income, expense, transaction_count
      from pg_temp.month_summaries('91510000-0000-4000-8000-000000000002')$$,
    $$values ('2099-03', 0::numeric, 70000::numeric, 2), ('2099-04', 0::numeric, 0::numeric, 1)$$,
    '筛选妻子账户：医院份额 7 万，退款已抵在原支出上（业务净额 0）只计笔数；转入方不计手续费但计笔数'
);
select results_eq(
    $$select group_key, expense, shared_count
      from pg_temp.month_summaries('91510000-0000-4000-8000-000000000001',
        p_category_id => '91520000-0000-4000-8000-000000000002')$$,
    $$values ('2099-03', 40000::numeric, 1)$$,
    '筛选我的账户 + 治疗费：命中明细全额 4 万，带共同支付统计'
);
select results_eq(
    $$select group_key, income, expense, transaction_count
      from pg_temp.month_summaries(p_holder_id => '00000000-0000-4000-8000-000000000031')$$,
    $$values ('2099-03', 0::numeric, 51000::numeric, 2), ('2099-04', 0::numeric, 220::numeric, 1)$$,
    '筛选持有人：普通记录一律取实际收付（购物 1000，退款进了妻子账户不计）'
);
select results_eq(
    $$select group_key, expense, transaction_count
      from pg_temp.month_summaries('91510000-0000-4000-8000-000000000002', p_record_type => 'expense')$$,
    $$values ('2099-03', 70000::numeric, 1)$$,
    '筛选妻子账户 + 支出：转入方的转账不算支出'
);

-- 时间分组与按日分组合计一致。
select is(
    (select sum(expense) from public.load_transaction_group_summaries_with_special_status(
        p_ledger_id => '91500000-0000-4000-8000-000000000001', p_group_by => 'day',
        p_account_id => '91510000-0000-4000-8000-000000000001', p_limit => 100)),
    50920::numeric,
    '按日分组合计与按月一致'
);
select is(
    (select count(*) from public.load_transaction_group_summaries_with_special_status(
        p_ledger_id => '91500000-0000-4000-8000-000000000001', p_group_by => 'month',
        p_account_id => '91510000-0000-4000-8000-000000000001', p_offset => 1, p_limit => 1)),
    1::bigint,
    '有账户筛选的时间分组可分页'
);
select is(
    (select group_key from public.load_transaction_group_summaries_with_special_status(
        p_ledger_id => '91500000-0000-4000-8000-000000000001', p_group_by => 'month',
        p_account_id => '91510000-0000-4000-8000-000000000001', p_limit => 1)),
    '2099-04',
    '按最新记录时间倒序'
);

select * from finish();
rollback;
