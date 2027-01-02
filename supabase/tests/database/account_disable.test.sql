begin;
set local search_path = public, extensions;
select no_plan();

-- #1597 账户可以手动停用 / 重新启用。
select col_type_is('public', 'account', 'is_disabled', 'boolean', '停用状态为布尔值');
select col_not_null('public', 'account', 'is_disabled', '停用状态不为 NULL');
select is((select count(*) from public.account where is_disabled), 0::bigint, '已有账户默认都是使用中');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000031', true);
set local role authenticated;

select lives_ok($$
    select public.create_account_with_holders(
        '00000000-0000-4000-8000-000000000032', '停用测试', 'bank', 'JPY', 0
    )
$$, '新建账户');

select lives_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}', p_is_disabled := true
    )
    from public.account where name = '停用测试'
$$, '编辑时可以停用');
select is((select is_disabled from public.account where name = '停用测试'), true, '停用后为 true');

select lives_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}'
    )
    from public.account where name = '停用测试'
$$, '不传停用状态也能保存');
select is((select is_disabled from public.account where name = '停用测试'), true, '不传时保留原值');

select lives_ok($$
    select public.update_account_with_balance_adjustment(
        ledger_id, id, name, type, currency, '{}', p_is_disabled := false
    )
    from public.account where name = '停用测试'
$$, '可以重新启用');
select is((select is_disabled from public.account where name = '停用测试'), false, '重新启用后为 false');

select * from finish();
rollback;
