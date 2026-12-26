-- 定期记账（#1350）：表的权限，以及「自动记下」以规则创建人的身份写入、同一到期日只写一次。
begin;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('7e5b1350-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.s(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.act(n integer) returns text language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', pg_temp.s(n), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.err(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return 'ok';
exception when others then
  return sqlstate;
end;
$$;

-- 用户 31 是所有者，34 是成员，37 是只读成员。
insert into public.ledger(id, name, base_currency, owner_user_id, created_by, updated_by)
values(pg_temp.u(1), '定期记账测试账本', 'JPY', pg_temp.s(31), pg_temp.s(31), pg_temp.s(31));
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.s(31), 'owner', 'active', now(), pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(1), pg_temp.s(34), 'member', 'active', now(), pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(1), pg_temp.s(37), 'viewer', 'active', now(), pg_temp.s(31), pg_temp.s(31));
insert into public.account(id, ledger_id, name, type, currency, created_by, updated_by)
values (pg_temp.u(2), pg_temp.u(1), '银行', 'bank', 'JPY', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(3), pg_temp.u(1), '信用卡', 'credit_card', 'JPY', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, created_by, updated_by)
values (pg_temp.u(4), pg_temp.u(1), null, 'expense', '住房', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, created_by, updated_by)
values (pg_temp.u(5), pg_temp.u(1), pg_temp.u(4), 'expense', '房租', pg_temp.s(31), pg_temp.s(31));
insert into public.merchant(id, ledger_id, name, created_by, updated_by)
values (pg_temp.u(6), pg_temp.u(1), '房东', pg_temp.s(31), pg_temp.s(31));

select diag('表权限');
select ok((select relrowsecurity from pg_class where oid = 'public.recurring_entry'::regclass), '规则表启用 RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.recurring_entry_occurrence'::regclass), '已处理表启用 RLS');
select ok(not has_table_privilege('anon', 'public.recurring_entry', 'select'), 'anon 不能读取规则');
select ok(not has_table_privilege('authenticated', 'public.recurring_entry_occurrence', 'update'), '已处理记录不能修改');
select ok(not has_function_privilege('authenticated',
  'public.create_recurring_entry_transaction(uuid,date,timestamptz,jsonb)', 'execute'), '用户不能直接调用自动记下');

set local role authenticated;
select pg_temp.act(34);
insert into public.recurring_entry(id, ledger_id, created_by, frequency, day_rule, holiday_country,
  due_action, start_date, generate_from, template)
values (pg_temp.u(10), pg_temp.u(1), pg_temp.s(34), 'monthly', 'last_workday', 'jp', 'auto',
  '2026-12-01', '2026-12-01', jsonb_build_object('type', 'expense'));
insert into public.recurring_entry(id, ledger_id, created_by, frequency, day_of_month, holiday_country,
  due_action, start_date, generate_from, template)
values (pg_temp.u(11), pg_temp.u(1), pg_temp.s(34), 'monthly', 27, 'jp', 'auto',
  '2026-12-01', '2026-12-01', jsonb_build_object('type', 'transfer'));
select is((select count(*)::integer from public.recurring_entry where ledger_id = pg_temp.u(1)), 2, '成员可以新增规则');
select is(pg_temp.err(format(
  'insert into public.recurring_entry(ledger_id, created_by, frequency, day_of_month, holiday_country, due_action, start_date, generate_from, template) values (%L, %L, %L, 1, %L, %L, %L, %L, %L)',
  pg_temp.u(1), pg_temp.s(31), 'monthly', 'jp', 'auto', '2026-12-01', '2026-12-01', '{"type":"expense"}')),
  '42501', '不能以别人的名义新增');
select is(pg_temp.err(format(
  'insert into public.recurring_entry(ledger_id, created_by, frequency, holiday_country, due_action, start_date, generate_from, template) values (%L, %L, %L, %L, %L, %L, %L, %L)',
  pg_temp.u(1), pg_temp.s(34), 'weekly', 'jp', 'auto', '2026-12-01', '2026-12-01', '{"type":"expense"}')),
  '23514', '每周规则必须有周几');

select pg_temp.act(37);
select is((select count(*)::integer from public.recurring_entry where ledger_id = pg_temp.u(1)), 2, '只读成员可以查看');
select is(pg_temp.err(format(
  'insert into public.recurring_entry_occurrence(recurring_entry_id, due_date, status) values (%L, %L, %L)',
  pg_temp.u(10), '2026-12-30', 'skipped')), '42501', '只读成员不能跳过待记账');
update public.recurring_entry set due_action = 'remind' where id = pg_temp.u(10);
select is((select due_action from public.recurring_entry where id = pg_temp.u(10)), 'auto', '只读成员不能修改');

select pg_temp.act(31);
update public.recurring_entry set holiday_shift = 'previous' where id = pg_temp.u(11);
select is((select holiday_shift from public.recurring_entry where id = pg_temp.u(11)), 'previous', '所有者可以修改成员的规则');
insert into public.recurring_entry_occurrence(recurring_entry_id, due_date, status)
values (pg_temp.u(10), '2026-11-30', 'skipped');
select is((select count(*)::integer from public.recurring_entry_occurrence where recurring_entry_id = pg_temp.u(10)), 1, '可以跳过待记账');
select is(pg_temp.err(format(
  'insert into public.recurring_entry_occurrence(recurring_entry_id, due_date, status, auto) values (%L, %L, %L, true)',
  pg_temp.u(10), '2026-10-31', 'recorded')) <> 'ok', true, '用户不能标成自动记下');
select is((select name from public.recurring_entry where id = pg_temp.u(10)), null, '默认没有名字');
select is((select enabled from public.recurring_entry where id = pg_temp.u(10)), true, '默认启用');
select is((select auto_time from public.recurring_entry where id = pg_temp.u(10)), '12:00'::time, '默认 12:00 自动记下');

reset role;
select diag('自动记下');
select isnt(public.create_recurring_entry_transaction(pg_temp.u(10), '2026-12-30', '2026-12-30T00:00:00+09:00',
  jsonb_build_object('type', 'expense', 'merchantId', pg_temp.u(6), 'note', '12 月房租',
    'items', jsonb_build_array(jsonb_build_object('categoryId', pg_temp.u(5), 'amount', 85000, 'id', null, 'specialStatus', null)),
    'payments', jsonb_build_array(jsonb_build_object('accountId', pg_temp.u(2))))), null, '写入普通记录');
select is(
  (select created_by from public.transaction_record r
   join public.recurring_entry_occurrence o on o.transaction_record_id = r.id
   where o.recurring_entry_id = pg_temp.u(10) and o.due_date = '2026-12-30'),
  pg_temp.s(34), '记录的记账人是规则创建人');
select is((select auto from public.recurring_entry_occurrence
  where recurring_entry_id = pg_temp.u(10) and due_date = '2026-12-30'), true, '自动记下的标成 auto');
select is(
  (select sum(amount)::integer from public.transaction_item ti
   join public.recurring_entry_occurrence o on o.transaction_record_id = ti.transaction_record_id
   where o.recurring_entry_id = pg_temp.u(10)),
  85000, '金额与内容一致');
select is(public.create_recurring_entry_transaction(pg_temp.u(10), '2026-12-30', '2026-12-30T00:00:00+09:00',
  jsonb_build_object('type', 'expense')), null, '同一到期日不再写入');
select is(public.create_recurring_entry_transaction(pg_temp.u(10), '2026-11-30', '2026-11-30T00:00:00+09:00',
  jsonb_build_object('type', 'expense')), null, '跳过的到期日不写入');
select isnt(public.create_recurring_entry_transaction(pg_temp.u(11), '2026-12-28', '2026-12-28T00:00:00+09:00',
  jsonb_build_object('type', 'transfer', 'fromAccountId', pg_temp.u(2), 'toAccountId', pg_temp.u(3),
    'amount', 52300, 'toAmount', null, 'feeAmount', null, 'note', null)), null, '写入转账');
select is((select count(*)::integer from public.transaction_record where ledger_id = pg_temp.u(1)), 2, '共写入 2 笔');

select diag('记下的那笔被删除（#1437）');
update public.transaction_record r
set status = 'deleted', deleted_at = now(), deleted_by = pg_temp.s(31)
from public.recurring_entry_occurrence o
where o.transaction_record_id = r.id and o.recurring_entry_id = pg_temp.u(10) and o.due_date = '2026-12-30';
select is((select status from public.recurring_entry_occurrence
  where recurring_entry_id = pg_temp.u(10) and due_date = '2026-12-30'), 'skipped', '记录被删除后这一期改为跳过');
update public.transaction_record r
set status = 'active', deleted_at = null, deleted_by = null
from public.recurring_entry_occurrence o
where o.transaction_record_id = r.id and o.recurring_entry_id = pg_temp.u(10) and o.due_date = '2026-12-30';
select is((select status from public.recurring_entry_occurrence
  where recurring_entry_id = pg_temp.u(10) and due_date = '2026-12-30'), 'recorded', '恢复记录后这一期改回已记');
select is((select status from public.recurring_entry_occurrence
  where recurring_entry_id = pg_temp.u(10) and due_date = '2026-11-30'), 'skipped', '手动跳过的一期不受影响');

update public.recurring_entry set enabled = false where id = pg_temp.u(11);
select is(public.create_recurring_entry_transaction(pg_temp.u(11), '2027-01-27', '2027-01-27T00:00:00+09:00',
  jsonb_build_object('type', 'transfer')), null, '关掉的规则不自动写入');
update public.recurring_entry set enabled = true, due_action = 'remind' where id = pg_temp.u(11);
select is(public.create_recurring_entry_transaction(pg_temp.u(11), '2027-01-27', '2027-01-27T00:00:00+09:00',
  jsonb_build_object('type', 'transfer')), null, '「提醒我记账」的规则不自动写入');

-- 成员离开账本后，自动记下失败，到期日保持未处理。
-- （同一测试事务里 RPC 切换的身份还在，先清掉再以管理员身份改成员状态。）
select set_config('request.jwt.claims', '', true);
select set_config('request.jwt.claim.sub', '', true);
update public.ledger_member set status = 'removed', removed_at = now() where ledger_id = pg_temp.u(1) and user_id = pg_temp.s(34);
select is(pg_temp.err(format(
  'select public.create_recurring_entry_transaction(%L, %L, %L, %L)', pg_temp.u(10), '2027-01-29',
  '2027-01-29T00:00:00+09:00', jsonb_build_object('type', 'expense', 'merchantId', pg_temp.u(6), 'note', null,
    'items', jsonb_build_array(jsonb_build_object('categoryId', pg_temp.u(5), 'amount', 85000, 'id', null, 'specialStatus', null)),
    'payments', jsonb_build_array(jsonb_build_object('accountId', pg_temp.u(2)))))) <> 'ok', true,
  '创建人已不能记账时写入失败');
select is((select count(*)::integer from public.recurring_entry_occurrence
  where recurring_entry_id = pg_temp.u(10) and due_date = '2027-01-29'), 0, '失败的到期日不算已处理');

select * from finish();
rollback;
