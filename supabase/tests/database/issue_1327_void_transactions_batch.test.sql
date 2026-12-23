begin;
set local search_path = public, extensions;
select no_plan();

-- Issue #1327：批量删除明细。能删的照删，不能删的跳过并返回原因。
create function pg_temp.act(p_user uuid) returns void language sql as $$
    select set_config('request.jwt.claims',
        jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

update public.ledger
set transaction_item_special_status_enabled = true
where id = '00000000-0000-4000-8000-000000000032';

-- 退款/报销关联：13270001 原支出（待报销）← 13270002 报销收入。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id, title, created_by, updated_by
)
select v.id, source_record.ledger_id, 'normal', 'active', v.transaction_at,
       source_record.merchant_id, v.title,
       '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'
from public.transaction_record source_record
cross join (values
    ('13270000-0000-4000-8000-000000000001'::uuid, '2099-04-10 00:00:00+00'::timestamptz, '1327 原支出'),
    ('13270000-0000-4000-8000-000000000002'::uuid, '2099-04-10 00:01:00+00'::timestamptz, '1327 报销收入')
) v(id, transaction_at, title)
where source_record.id = '00000000-0000-4000-8000-000000009001';

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
values
    ('13271000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
     '13270000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000043',
     '00000000-0000-4000-8000-000000005021', 100, 0, -100, 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031',
     '2090-01-01 00:00:00+00', '2090-01-01 00:00:00+00', 'pending_reimbursement'),
    ('13271000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
     '13270000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000043',
     '00000000-0000-4000-8000-000000005002', 100, 0, 100, 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031',
     '2090-01-01 00:00:00+00', '2090-01-01 00:00:00+00', null)
) item(
    id, ledger_id, transaction_record_id, account_id, category_id, amount, discount_amount,
    balance_delta, sort_order, created_by, updated_by, created_at, updated_at, special_status
);

select public.apply_transaction_item_links(
    '00000000-0000-4000-8000-000000000032',
    '13271000-0000-4000-8000-000000000002',
    jsonb_build_object('reimbursementItemId', '13271000-0000-4000-8000-000000000001'),
    '00000000-0000-4000-8000-000000000031'
);

select pg_temp.act('00000000-0000-4000-8000-000000000031');
set local role authenticated;

create temporary table batch_account as select public.create_account_with_holders(
    '00000000-0000-4000-8000-000000000032', '批量删除测试', 'cash', 'JPY', 0, '{}'::uuid[]
) as id;
create temporary table archived_account as select public.create_account_with_holders(
    '00000000-0000-4000-8000-000000000032', '批量删除归档', 'cash', 'JPY', 0, '{}'::uuid[]
) as id;
create temporary table batch_record (seq integer, id uuid);
insert into batch_record
select seq, public.create_balance_adjustment_transaction(
    '00000000-0000-4000-8000-000000000032', (select id from batch_account),
    seq * 100, '2020-01-02 03:04:05+09', '批量 ' || seq)
from generate_series(1, 3) seq;
insert into batch_record
select 9, public.create_balance_adjustment_transaction(
    '00000000-0000-4000-8000-000000000032', (select id from archived_account),
    500, '2020-01-02 03:04:05+09', '归档账户');

reset role;
update public.account set is_archived = true, archived_at = now() where id = (select id from archived_account);
set local role authenticated;

select throws_ok(
    $$select * from public.void_transactions('00000000-0000-4000-8000-000000000032', '{}'::uuid[])$$,
    '22023', 'transaction_batch_size_invalid', '一笔都没选时拒绝');

select results_eq(
    $$select outcome, count(*)::integer from public.void_transactions(
        '00000000-0000-4000-8000-000000000032',
        array[
            (select id from batch_record where seq = 1),
            (select id from batch_record where seq = 2),
            (select id from batch_record where seq = 2),
            (select id from batch_record where seq = 9),
            '13270000-0000-4000-8000-000000000001'::uuid,
            '13279999-0000-4000-8000-000000000000'::uuid
        ]) group by outcome order by outcome$$,
    $$values ('account_archived', 1), ('deleted', 2), ('linked', 1), ('not_found', 1)$$,
    '能删的照删，重复的只算一次，其余按原因跳过');

select is((select current_balance from public.account where id = (select id from batch_account)),
    300::numeric, '删除的余额调整已从余额里扣回');

select results_eq(
    $$select outcome from public.void_transactions(
        '00000000-0000-4000-8000-000000000032',
        array['13270000-0000-4000-8000-000000000001'::uuid,
              '13270000-0000-4000-8000-000000000002'::uuid])
      order by outcome$$,
    $$values ('deleted'), ('deleted')$$,
    '报销收入和原支出一起选时，先删收入，原支出也能删除');

reset role;
select is((select count(*)::integer from public.transaction_record
           where id in ('13270000-0000-4000-8000-000000000001', '13270000-0000-4000-8000-000000000002')
             and status = 'deleted'), 2, '两笔都已删除');

select pg_temp.act('00000000-0000-4000-8000-000000000099');
set local role authenticated;
select throws_ok(
    $$select * from public.void_transactions('00000000-0000-4000-8000-000000000032',
        array['13279999-0000-4000-8000-000000000000'::uuid])$$,
    '42501', 'ledger_forbidden', '不是账本成员不能删除');

select * from finish();
rollback;
