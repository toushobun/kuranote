begin;

set local search_path = public, extensions;

select plan(34);

select has_column(
    'public',
    'transaction_item',
    'manually_settled',
    '原支出明细包含手动结清标记'
);
select has_column(
    'public',
    'transaction_item_with_refund_and_manual_settlement',
    'is_settled',
    '结清视图提供统一结清字段'
);

update public.ledger
set transaction_item_special_status_enabled = true
where id = '00000000-0000-4000-8000-000000000032';

insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    title, created_by, updated_by
)
select
    ('12060000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid,
    base.ledger_id,
    'normal',
    'active',
    '2091-01-01 00:00:00+00'::timestamptz + seq * interval '1 minute',
    base.merchant_id,
    'Issue 1206 ' || seq,
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
from public.transaction_record base
cross join generate_series(1, 11) seq
where base.id = '00000000-0000-4000-8000-000000009001';

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
    select
        ('12061000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as id,
        '00000000-0000-4000-8000-000000000032'::uuid as ledger_id,
        ('12060000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as transaction_record_id,
        '00000000-0000-4000-8000-000000000043'::uuid as account_id,
        case
            when seq in (4, 5, 8, 9, 10)
                then (select id from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund')
            when seq = 6
                then (select id from public.category where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'reimbursement')
            else '00000000-0000-4000-8000-000000005021'::uuid
        end as category_id,
        case
            when seq in (1, 2, 3, 7, 11) then 100
            when seq = 4 then 100
            when seq = 5 then 30
            when seq = 6 then 30
            when seq = 8 then 30
            when seq = 9 then 90
            else 10
        end::numeric as amount,
        case
            when seq = 3 then 'pending_reimbursement'::public.transaction_item_special_status
            else null::public.transaction_item_special_status
        end as special_status,
        seq as sort_order,
        '00000000-0000-4000-8000-000000000031'::uuid as created_by,
        '00000000-0000-4000-8000-000000000031'::uuid as updated_by
    from generate_series(1, 11) seq
) item;

-- 全额退款、部分退款、待报销、后续退款和未关联支出。
select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12061000-0000-4000-8000-000000000004',
    jsonb_build_object(
        'refundedItemId', '12061000-0000-4000-8000-000000000001',
        'manuallySettled', false
    ),
    '00000000-0000-4000-8000-000000000031'
);
select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12061000-0000-4000-8000-000000000005',
    jsonb_build_object(
        'refundedItemId', '12061000-0000-4000-8000-000000000002',
        'manuallySettled', false
    ),
    '00000000-0000-4000-8000-000000000031'
);
select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12061000-0000-4000-8000-000000000006',
    jsonb_build_object(
        'reimbursementItemId', '12061000-0000-4000-8000-000000000003',
        'manuallySettled', false
    ),
    '00000000-0000-4000-8000-000000000031'
);
select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12061000-0000-4000-8000-000000000008',
    jsonb_build_object(
        'refundedItemId', '12061000-0000-4000-8000-000000000007',
        'manuallySettled', false
    ),
    '00000000-0000-4000-8000-000000000031'
);

-- 原支出页的「手动结清」开关随「保存修改」走关联编辑 RPC，结清标记直接作用于该支出明细。
create function pg_temp.save_expense_manual_settlement(
    p_record_id uuid, p_item_id uuid, p_manually_settled boolean
)
returns void
language sql
as $fn$
    select public.update_linked_transaction_edit(
        '00000000-0000-4000-8000-000000000032',
        p_record_id,
        (select transaction_at from public.transaction_record where id = p_record_id),
        (select merchant_id from public.transaction_record where id = p_record_id),
        null,
        (select jsonb_build_array(jsonb_build_object(
            'transactionItemId', id, 'expectedUpdatedAt', updated_at,
            'amount', amount, 'categoryId', category_id,
            'manuallySettled', p_manually_settled
        )) from public.transaction_item where id = p_item_id),
        tests.current_transaction_payments(p_record_id)
    );
$fn$;

select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

select is(
    (select manually_settled from public.transaction_item where id = '12061000-0000-4000-8000-000000000011'),
    false,
    '未关联支出默认没有手动结清标记'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000011'),
    false,
    '没有退款或报销关联时手动结清不生效'
);
select throws_ok(
    $$select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000011', '12061000-0000-4000-8000-000000000011', true
    )$$,
    'P0001',
    'linked_transaction_edit_forbidden',
    '没有抵消金额时不能启用手动结清'
);

select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000001'),
    true,
    '自然全额抵完也判定为已结清'
);
select is(
    (select manually_settled from public.transaction_item where id = '12061000-0000-4000-8000-000000000001'),
    false,
    '自然结清不需要写入手动标记'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    false,
    '部分退款且未手动结清时仍未结清'
);

select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000002', '12061000-0000-4000-8000-000000000002', true
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    true,
    '部分退款加手动标记后判定为已结清'
);
select is(
    (select business_net_amount from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    70::numeric,
    '手动结清不改变原支出的业务净额'
);
select is(
    public.load_transaction_offset_entry(
        '00000000-0000-4000-8000-000000000032',
        '12060000-0000-4000-8000-000000000002', 'refund'
    )->'entry'->'candidates'->0->>'manuallySettled',
    'true',
    '从原记录发起退款返回手动结清标记'
);
select is(
    public.load_transaction_offset_entry(
        '00000000-0000-4000-8000-000000000032',
        '12060000-0000-4000-8000-000000000002', 'refund'
    )->'entry'->'candidates'->0->>'isSettled',
    'true',
    '从原记录发起退款不会将手动结清候选自动预填'
);
select is(
    public.load_transaction_offset_entry(
        '00000000-0000-4000-8000-000000000032',
        '12060000-0000-4000-8000-000000000002', 'refund'
    )->'entry'->'candidates'->0->>'remainingRefundableAmount',
    '70',
    '从原记录发起退款返回实际剩余而不把手动结清差额归零'
);
select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000002', '12061000-0000-4000-8000-000000000002', false
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    false,
    '取消手动结清后恢复为未结清'
);

-- 已保存退款的小票只切换结清标记，也必须通过原有原子编辑 RPC 保存。
select public.update_linked_transaction_edit(
    '00000000-0000-4000-8000-000000000032',
    '12060000-0000-4000-8000-000000000005',
    (select transaction_at from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    (select merchant_id from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    null,
    (select jsonb_build_array(jsonb_build_object(
        'transactionItemId', id, 'expectedUpdatedAt', updated_at,
        'amount', amount, 'categoryId', category_id, 'manuallySettled', true
    )) from public.transaction_item where id = '12061000-0000-4000-8000-000000000005'),
    tests.current_transaction_payments('12060000-0000-4000-8000-000000000005')
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    true,
    '编辑保存的退款后原支出手动结清'
);
select is(
    (select business_net_amount from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    70::numeric,
    '编辑手动结清不改变净额'
);

-- 已手动结清后把退款金额改成超过原支出（倒赚），原支出的手动结清标记同步清除。
select public.update_linked_transaction_edit(
    '00000000-0000-4000-8000-000000000032',
    '12060000-0000-4000-8000-000000000005',
    (select transaction_at from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    (select merchant_id from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    null,
    (select jsonb_build_array(jsonb_build_object(
        'transactionItemId', id, 'expectedUpdatedAt', updated_at,
        'amount', 120, 'categoryId', category_id
    )) from public.transaction_item where id = '12061000-0000-4000-8000-000000000005'),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000043', 'amount', 120
    ))
);
select is(
    (select manually_settled from public.transaction_item where id = '12061000-0000-4000-8000-000000000002'),
    false,
    '退款改成倒赚后原支出的手动结清标记同步清除'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    true,
    '退款改成倒赚后原支出按自然抵完判定为已结清'
);
-- 改回部分退款后不会自动恢复手动结清，需要用户重新开启。
select public.update_linked_transaction_edit(
    '00000000-0000-4000-8000-000000000032',
    '12060000-0000-4000-8000-000000000005',
    (select transaction_at from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    (select merchant_id from public.transaction_record where id = '12060000-0000-4000-8000-000000000005'),
    null,
    (select jsonb_build_array(jsonb_build_object(
        'transactionItemId', id, 'expectedUpdatedAt', updated_at,
        'amount', 30, 'categoryId', category_id
    )) from public.transaction_item where id = '12061000-0000-4000-8000-000000000005'),
    jsonb_build_array(jsonb_build_object(
        'accountId', '00000000-0000-4000-8000-000000000043', 'amount', 30
    ))
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000002'),
    false,
    '退款改回部分金额后原支出恢复未结清'
);

select is(
    (select special_status::text from public.transaction_item where id = '12061000-0000-4000-8000-000000000003'),
    'pending_reimbursement',
    '部分报销的原支出初始仍为待报销'
);
select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000003', '12061000-0000-4000-8000-000000000003', true
);
select is(
    (select special_status::text from public.transaction_item where id = '12061000-0000-4000-8000-000000000003'),
    'reimbursed',
    '待报销原支出手动结清后转为已报销'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000003'),
    true,
    '手动结清的部分报销原支出进入已结清分组'
);
select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000003', '12061000-0000-4000-8000-000000000003', false
);
select is(
    (select special_status::text from public.transaction_item where id = '12061000-0000-4000-8000-000000000003'),
    'pending_reimbursement',
    '取消报销原支出的手动结清后恢复待报销'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000003'),
    false,
    '取消手动结清后报销原支出退出已结清分组'
);

select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000007', '12061000-0000-4000-8000-000000000007', true
);
select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '12061000-0000-4000-8000-000000000009',
    jsonb_build_object(
        'refundedItemId', '12061000-0000-4000-8000-000000000007',
        'manuallySettled', true
    ),
    '00000000-0000-4000-8000-000000000031'
);
select is(
    (select remaining_offset_amount from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000007'),
    -20::numeric,
    '手动结清后新退款仍先抵剩余金额，再产生倒赚'
);
select is(
    public.load_transaction_offset_entry(
        '00000000-0000-4000-8000-000000000032',
        '12060000-0000-4000-8000-000000000007', 'refund'
    )->'entry'->'candidates'->0->>'remainingRefundableAmount',
    '-20',
    '从旧记录发起退款保留超额核销的有符号余额'
);

select is(
    (select business_net_amount from public.transaction_item_with_refund where id = '12061000-0000-4000-8000-000000000009'),
    20::numeric,
    '新退款超过原支出剩余部分的金额仍按现有规则计入收入'
);
select is(
    (select manually_settled from public.transaction_item where id = '12061000-0000-4000-8000-000000000007'),
    false,
    '后续退款抵完原支出（含倒赚）后同步清除手动结清标记'
);
select is(
    (select is_settled from public.transaction_item_with_refund_and_manual_settlement where id = '12061000-0000-4000-8000-000000000007'),
    true,
    '清除手动标记后仍按自然抵完判定为已结清'
);

select ok(
    exists (
        select 1
        from public.ledger_member
        where ledger_id = '00000000-0000-4000-8000-000000000032'
          and user_id = '00000000-0000-4000-8000-000000000034'
          and role = 'member'
    ),
    '权限测试使用账本中的只读 member'
);
set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000034","role":"authenticated"}',
    true
);
select throws_ok(
    $$select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000002', '12061000-0000-4000-8000-000000000002', true
    )$$,
    '42501',
    'permission_denied',
    '只读 member 不能修改其他成员创建的原支出结清标记'
);
reset role;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

select throws_ok(
    $$select pg_temp.save_expense_manual_settlement(
    '12060000-0000-4000-8000-000000000010', '12061000-0000-4000-8000-000000000010', true
    )$$,
    'P0001',
    'linked_transaction_edit_forbidden',
    '没有关联原支出的收入明细不能设置手动结清'
);
select throws_ok(
    $$update public.transaction_item
      set manually_settled = true
      where id = '12061000-0000-4000-8000-000000000010'$$,
    '22023',
    'manual_settlement_expense_only',
    '数据库触发器阻止收入明细设置手动结清标记'
);

select ok(
    not exists (
        select 1 from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'set_transaction_item_manually_settled'
    ),
    '点击即生效的结清 RPC 已删除，结清只随保存生效'
);

select * from finish();
rollback;
