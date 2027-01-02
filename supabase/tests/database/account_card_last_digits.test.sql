begin;
set local search_path = public, extensions;
select no_plan();

-- #1583 账户登记卡号后四位（可多个）。
select col_type_is('public', 'account', 'card_last_digits', 'text[]', '卡号后四位为文本数组');
select col_not_null('public', 'account', 'card_last_digits', '卡号后四位不为 NULL');
select is((select count(*) from public.account where card_last_digits <> '{}'), 0::bigint, '已有账户默认没有卡号后四位');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000031', true);
set local role authenticated;

select lives_ok($$
    select public.create_account_with_holders(
        '00000000-0000-4000-8000-000000000032', '卡号测试', 'credit_card', 'JPY', 0,
        p_card_last_digits := array['6337', '1024']
    )
$$, '创建时可以填多个卡号后四位');
select is((select card_last_digits from public.account where name = '卡号测试'), array['6337', '1024'], '创建保存卡号后四位');

select lives_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}'
    )
    from public.account where name = '卡号测试'
$$, '不传卡号后四位也能保存');
select is((select card_last_digits from public.account where name = '卡号测试'), array['6337', '1024'], '不传时保留原值');

select lives_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}', p_card_last_digits := '{}'
    )
    from public.account where name = '卡号测试'
$$, '传空数组清除');
select is((select card_last_digits from public.account where name = '卡号测试'), '{}'::text[], '清除后为空');

select throws_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}', p_card_last_digits := array['633']
    )
    from public.account where name = '卡号测试'
$$, '23514', 'new row for relation "account" violates check constraint "account_card_last_digits_check"', '不是 4 位数字时拒绝');
select throws_ok($$
    select public.create_account_with_holders(
        '00000000-0000-4000-8000-000000000032', '卡号过多测试', 'credit_card', 'JPY', 0,
        p_card_last_digits := array['1000','1001','1002','1003','1004','1005','1006','1007','1008','1009','1010']
    )
$$, '23514', 'new row for relation "account" violates check constraint "account_card_last_digits_check"', '超过 10 个时拒绝');

select * from finish();
rollback;
