begin;

set local search_path = public, extensions;

select plan(27);

update public.ledger
set transaction_item_special_status_enabled = true
where id = '00000000-0000-4000-8000-000000000032';

insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    title, created_by, updated_by
)
select
    ('59870000-0000-4000-8000-' || lpad(sequence_number::text, 12, '0'))::uuid,
    source_record.ledger_id,
    'normal',
    'active',
    source_record.transaction_at + sequence_number * interval '1 minute',
    source_record.merchant_id,
    'Issue 598 PR4 状态重算测试 ' || sequence_number,
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
from public.transaction_record source_record
cross join generate_series(1, 11) sequence_number
where source_record.id = '00000000-0000-4000-8000-000000009001';

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
select
    ('59880000-0000-4000-8000-' || lpad(item.sequence_number::text, 12, '0'))::uuid,
    '00000000-0000-4000-8000-000000000032'::uuid,
    ('59870000-0000-4000-8000-' || lpad(item.sequence_number::text, 12, '0'))::uuid,
    '00000000-0000-4000-8000-000000000043'::uuid,
    case item.category_type
        when 'expense' then '00000000-0000-4000-8000-000000005021'::uuid
        else '00000000-0000-4000-8000-000000005002'::uuid
    end,
    item.amount,
    0,
    case item.category_type when 'expense' then -item.amount else item.amount end,
    0,
    '00000000-0000-4000-8000-000000000031'::uuid,
    '00000000-0000-4000-8000-000000000031'::uuid,
    item.special_status::public.transaction_item_special_status
from (
    values
        (1, 'expense', 100::numeric, null),
        (2, 'expense', 100::numeric, 'pending_reimbursement'),
        (3, 'expense', 100::numeric, 'pending_reimbursement'),
        (4, 'expense', 100::numeric, 'pending_reimbursement'),
        (5, 'income', 100::numeric, null),
        (6, 'income', 40::numeric, null),
        (7, 'income', 60::numeric, null),
        (8, 'income', 100::numeric, null),
        (9, 'income', 100::numeric, null),
        (10, 'income', 40::numeric, null),
        (11, 'income', 100::numeric, null)
) as item(sequence_number, category_type, amount, special_status)
) item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount, balance_delta, sort_order, created_by, updated_by, special_status
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000005',
            jsonb_build_object(
                'refundedItemId',
                '59880000-0000-4000-8000-000000000001'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '普通支出可以被全额退款'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000001'),
    null::public.transaction_item_special_status,
    '普通支出被全额退款后仍保持 NULL'
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000006',
            jsonb_build_object(
                'refundedItemId',
                '59880000-0000-4000-8000-000000000002'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '报销流程支出可以新增部分退款关联'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'pending_reimbursement'::public.transaction_item_special_status,
    '剩余额度大于零时保持待报销'
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000007',
            jsonb_build_object(
                'refundedItemId',
                '59880000-0000-4000-8000-000000000002'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '新增退款关联可以恰好补齐剩余额度'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'reimbursed'::public.transaction_item_special_status,
    '多笔关联恰好打平时保持已结清'
);

select lives_ok(
    $$
        delete from public.transaction_item_refund_link
        where refund_income_item_id =
              '59880000-0000-4000-8000-000000000007'
    $$,
    '删除退款关联会触发状态重算'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'pending_reimbursement'::public.transaction_item_special_status,
    '删除退款关联后从已结清回到待报销'
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000008',
            jsonb_build_object(
                'reimbursementItemId',
                '59880000-0000-4000-8000-000000000002'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '新增报销关联不按剩余额度截断'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'reimbursed'::public.transaction_item_special_status,
    '退款与报销组合核销超额后进入核销结余状态'
);

select lives_ok(
    $$
        delete from public.transaction_item_refund_link
        where refund_income_item_id =
              '59880000-0000-4000-8000-000000000006'
    $$,
    '核销结余状态删除部分关联会触发状态重算'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'reimbursed'::public.transaction_item_special_status,
    '核销从超额回落到恰好打平时恢复已结清'
);

select lives_ok(
    $$
        delete from public.transaction_item_reimbursement_link
        where reimbursement_income_item_id =
              '59880000-0000-4000-8000-000000000008'
    $$,
    '继续删除报销关联会再次触发状态重算'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000002'),
    'pending_reimbursement'::public.transaction_item_special_status,
    '核销从恰好打平继续回落后恢复待报销'
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000009',
            jsonb_build_object(
                'refundedItemId',
                '59880000-0000-4000-8000-000000000003'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '为收入失活场景建立全额退款关联'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000003'),
    'reimbursed'::public.transaction_item_special_status,
    '收入失活前目标处于已结清状态'
);

-- ALTER TABLE 不允许存在挂起的触发器事件，先立即执行付款明细的延迟校验与操作记录捕获。
set constraints
    public.validate_transaction_record_payments,
    public.transaction_record_capture_activity,
    public.transaction_item_capture_activity,
    public.transaction_payment_capture_activity,
    public.transaction_attachment_capture_activity,
    public.transaction_item_refund_link_capture_activity,
    public.transaction_item_reimbursement_link_capture_activity
immediate;
alter table public.transaction_record
disable trigger transaction_record_prevent_linked_void;

select lives_ok(
    $$
        update public.transaction_record
        set status = 'deleted',
            deleted_at = now(),
            deleted_by = '00000000-0000-4000-8000-000000000031'
        where id = '59870000-0000-4000-8000-000000000009'
    $$,
    '关联收入变为非 active 时触发状态重算'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000003'),
    'pending_reimbursement'::public.transaction_item_special_status,
    '关联收入失活后排除其核销金额并回到待报销'
);

select lives_ok(
    $$
        update public.transaction_record
        set status = 'active', deleted_at = null, deleted_by = null
        where id = '59870000-0000-4000-8000-000000000009'
    $$,
    '关联收入恢复 active 时再次触发状态重算'
);

alter table public.transaction_record
enable trigger transaction_record_prevent_linked_void;
set constraints public.validate_transaction_record_payments deferred;

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000003'),
    'reimbursed'::public.transaction_item_special_status,
    '关联收入恢复 active 后重新计入核销并变为已结清'
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000010',
            jsonb_build_object(
                'refundedItemId',
                '59880000-0000-4000-8000-000000000004'
            ),
            '00000000-0000-4000-8000-000000000031'
        );
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000011',
            jsonb_build_object(
                'reimbursementItemId',
                '59880000-0000-4000-8000-000000000004'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '同一支出可以依次新增退款与报销关联'
);

select is(
    (
        select concat(
            coalesce(sum(refund_link.refund_amount), 0),
            '/',
            coalesce(sum(reimbursement_link.reimbursement_amount), 0),
            '/',
            target.special_status
        )
        from public.transaction_item target
        left join public.transaction_item_refund_link refund_link
          on refund_link.refunded_item_id = target.id
        left join public.transaction_item_reimbursement_link reimbursement_link
          on reimbursement_link.target_expense_item_id = target.id
        where target.id = '59880000-0000-4000-8000-000000000004'
        group by target.special_status
    ),
    '40.00/100.00/reimbursed',
    '退款与报销完整金额同时计入并按负剩余额度判定核销结余'
);

-- UPDATE transaction_item_reimbursement_link 直接更换关联目标：
-- 验证旧目标与新目标都会被状态重算 trigger 正确处理，而不只是 INSERT / DELETE 路径。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    title, created_by, updated_by
)
select
    ('59870000-0000-4000-8000-' || lpad(sequence_number::text, 12, '0'))::uuid,
    source_record.ledger_id,
    'normal',
    'active',
    source_record.transaction_at + sequence_number * interval '1 minute',
    source_record.merchant_id,
    'Issue 598 PR4 状态重算测试 ' || sequence_number,
    '00000000-0000-4000-8000-000000000031',
    '00000000-0000-4000-8000-000000000031'
from public.transaction_record source_record
cross join generate_series(12, 14) sequence_number
where source_record.id = '00000000-0000-4000-8000-000000009001';

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
select
    ('59880000-0000-4000-8000-' || lpad(item.sequence_number::text, 12, '0'))::uuid,
    '00000000-0000-4000-8000-000000000032'::uuid,
    ('59870000-0000-4000-8000-' || lpad(item.sequence_number::text, 12, '0'))::uuid,
    '00000000-0000-4000-8000-000000000043'::uuid,
    case item.category_type
        when 'expense' then '00000000-0000-4000-8000-000000005021'::uuid
        else '00000000-0000-4000-8000-000000005002'::uuid
    end,
    item.amount,
    0,
    case item.category_type when 'expense' then -item.amount else item.amount end,
    0,
    '00000000-0000-4000-8000-000000000031'::uuid,
    '00000000-0000-4000-8000-000000000031'::uuid,
    item.special_status::public.transaction_item_special_status
from (
    values
        (12, 'expense', 100::numeric, 'pending_reimbursement'),
        (13, 'expense', 100::numeric, 'pending_reimbursement'),
        (14, 'income', 100::numeric, null)
) as item(sequence_number, category_type, amount, special_status)
) item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount, balance_delta, sort_order, created_by, updated_by, special_status
);

select lives_ok(
    $$
        select public.apply_transaction_item_links(
            '00000000-0000-4000-8000-000000000032',
            '59880000-0000-4000-8000-000000000014',
            jsonb_build_object(
                'reimbursementItemId',
                '59880000-0000-4000-8000-000000000012'
            ),
            '00000000-0000-4000-8000-000000000031'
        )
    $$,
    '新增报销关联建立 UPDATE 测试的初始已结清目标 A'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000012'),
    'reimbursed'::public.transaction_item_special_status,
    'UPDATE 测试前目标 A 处于已结清状态'
);

select lives_ok(
    $$
        update public.transaction_item_reimbursement_link
        set target_expense_item_id = '59880000-0000-4000-8000-000000000013'
        where reimbursement_income_item_id =
              '59880000-0000-4000-8000-000000000014'
    $$,
    'UPDATE 关联目标会同时触发旧目标与新目标的状态重算'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000012'),
    'pending_reimbursement'::public.transaction_item_special_status,
    'UPDATE 后旧目标 A 失去核销金额回到待报销'
);

select is(
    (select special_status from public.transaction_item
     where id = '59880000-0000-4000-8000-000000000013'),
    'reimbursed'::public.transaction_item_special_status,
    'UPDATE 后新目标 B 获得核销金额变为已结清'
);

select * from finish();
rollback;
