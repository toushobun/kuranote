-- 记账习惯按记账人判断：只看自己亲手记的；其他成员的记录和导入的记录都不算。
begin;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('7e5b0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.s(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.act(n integer) returns text language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', pg_temp.s(n), 'role', 'authenticated')::text, true)
$$;
create function pg_temp.act_uuid(p_user uuid) returns text language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_user, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.err(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return 'ok';
exception when others then
  return sqlstate;
end;
$$;

-- 独立账本：用户 31 是所有者，用户 34 是管理员。
insert into public.ledger(id, name, base_currency, owner_user_id, created_by, updated_by)
values(pg_temp.u(1), '习惯测试账本', 'JPY', pg_temp.s(31), pg_temp.s(31), pg_temp.s(31));
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.s(31), 'owner', 'active', now(), pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(1), pg_temp.s(34), 'admin', 'active', now(), pg_temp.s(31), pg_temp.s(31));
insert into public.account(id, ledger_id, name, type, currency, created_by, updated_by)
values (pg_temp.u(2), pg_temp.u(1), '所有者账户', 'cash', 'JPY', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(3), pg_temp.u(1), '管理员账户', 'cash', 'JPY', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, created_by, updated_by)
values (pg_temp.u(4), pg_temp.u(1), null, 'expense', '大分类', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, created_by, updated_by)
values (pg_temp.u(5), pg_temp.u(1), pg_temp.u(4), 'expense', '小分类', pg_temp.s(31), pg_temp.s(31));
-- 商家 11：两人都记过；商家 12：只有管理员记过；商家 13：只有导入的记录。
insert into public.merchant(id, ledger_id, name, created_by, updated_by)
select pg_temp.u(n), pg_temp.u(1), '习惯商家 ' || n, pg_temp.s(31), pg_temp.s(31) from generate_series(11, 13) n;

create function pg_temp.add_record(n integer, merchant integer, author integer, account integer)
returns void language plpgsql as $$
begin
  insert into public.transaction_record(id, ledger_id, type, transaction_at, merchant_id, created_by, updated_by)
  values(pg_temp.u(n), pg_temp.u(1), 'normal', '2099-01-01'::timestamptz + n * interval '1 minute',
    pg_temp.u(merchant), pg_temp.s(author), pg_temp.s(author));
  perform tests.insert_normal_transaction_items(jsonb_build_array(jsonb_build_object(
    'id', pg_temp.u(n + 1000), 'ledger_id', pg_temp.u(1), 'transaction_record_id', pg_temp.u(n),
    'account_id', pg_temp.u(account), 'category_id', pg_temp.u(5), 'amount', 100, 'sort_order', 0,
    'created_by', pg_temp.s(author), 'updated_by', pg_temp.s(author)
  )));
end;
$$;

select pg_temp.add_record(101, 11, 34, 3);
select pg_temp.add_record(102, 11, 34, 3);
select pg_temp.add_record(103, 11, 34, 3);
select pg_temp.add_record(104, 11, 31, 2);
select pg_temp.add_record(105, 12, 34, 3);
select pg_temp.add_record(106, 12, 34, 3);
-- 所有者导入的记录：数量最多、时间最近，但不算习惯。
select pg_temp.add_record(n, 13, 31, 2) from generate_series(107, 111) n;
select pg_temp.add_record(n, 11, 31, 3) from generate_series(112, 115) n;

insert into public.import_job(id, ledger_id, created_by, source, file_name, status)
values (pg_temp.u(20), pg_temp.u(1), pg_temp.s(31), 'suishouji', 'a.xlsx', 'running');
insert into public.import_job_unit(job_id, seq, unit)
select pg_temp.u(20), n - 107, '{}'::jsonb from generate_series(107, 115) n;

select diag('导入来源表');
select ok((select relrowsecurity from pg_class where oid = 'public.transaction_record_import_source'::regclass), '启用 RLS');
select ok(not has_table_privilege('authenticated', 'public.transaction_record_import_source', 'insert'), '用户不能直接写入');
select ok(not has_table_privilege('anon', 'public.transaction_record_import_source', 'select'), 'anon 不能读取');

set local role authenticated;
select pg_temp.act(31);
-- 导入执行写回记录 ID 时自动标记为导入。
update public.import_job_unit set status = 'succeeded', transaction_record_id = pg_temp.u(seq + 107)
where job_id = pg_temp.u(20);
select is((select count(*)::integer from public.transaction_record_import_source
  where ledger_id = pg_temp.u(1) and source = 'suishouji'), 9, '写回记录 ID 后记为随手记导入');
select is(pg_temp.err(format(
  'insert into public.transaction_record_import_source(transaction_record_id, ledger_id, source) values (%L, %L, %L)',
  pg_temp.u(101), pg_temp.u(1), 'excel')), '42501', '不能把亲手记的记录改成导入');

select diag('所有者：只看自己亲手记的，对方的和导入的都不算');
select is(
  (select array_agg(merchant_id order by ord) from (
    select merchant_id, row_number() over () ord
    from public.load_frequent_transaction_merchants(pg_temp.u(1), 8)) f),
  array[pg_temp.u(11)],
  '常用商家只列自己亲手记过的，不用对方的记录补齐，只有导入记录的商家不出现');
select is(
  (select record_count from public.load_frequent_transaction_merchants(pg_temp.u(1), 8) where merchant_id = pg_temp.u(11)),
  1::bigint, '自己记过的商家只按自己的次数算');
select is(
  (select jsonb_agg(h->>'id') from jsonb_array_elements(
    public.load_merchant_entry_history(pg_temp.u(1), pg_temp.u(11), 20)) h),
  jsonb_build_array(pg_temp.u(104)::text), '自己记过的商家只看自己亲手记的');
select is(
  public.load_merchant_entry_history(pg_temp.u(1), pg_temp.u(12), 20), '[]'::jsonb,
  '自己没记过的商家不看对方的记录，什么都不带出');
select is(
  public.load_merchant_entry_history(pg_temp.u(1), pg_temp.u(13), 20), '[]'::jsonb,
  '只有导入记录的商家不带出任何东西');

select diag('管理员：按自己的记录');
select pg_temp.act(34);
select is(
  (select record_count from public.load_frequent_transaction_merchants(pg_temp.u(1), 8) where merchant_id = pg_temp.u(11)),
  3::bigint, '管理员按自己的次数');
select is(
  (select array_agg(merchant_id order by record_count desc) from public.load_frequent_transaction_merchants(pg_temp.u(1), 8)),
  array[pg_temp.u(11), pg_temp.u(12)], '管理员的常用商家是自己记过的两个商家');
select is(
  (select jsonb_agg(h->>'id' order by h->>'id') from jsonb_array_elements(
    public.load_merchant_entry_history(pg_temp.u(1), pg_temp.u(11), 20)) h),
  jsonb_build_array(pg_temp.u(101)::text, pg_temp.u(102)::text, pg_temp.u(103)::text),
  '管理员只看自己亲手记的，不含所有者的手记和导入');
select is(
  (select count(*)::integer from public.transaction_record_import_source where ledger_id = pg_temp.u(1)),
  9, '同账本成员可以读取导入来源');

select diag('还没亲手记过的成员');
reset role;
insert into auth.users (id, aud, role, email)
values (pg_temp.u(40), 'authenticated', 'authenticated', 'habit-new-member@example.test');
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.u(40), 'member', 'active', now(), pg_temp.s(31), pg_temp.s(31));
set local role authenticated;
select pg_temp.act_uuid(pg_temp.u(40));
select is((select count(*)::integer from public.load_frequent_transaction_merchants(pg_temp.u(1), 8)), 0,
  '自己没记过任何商家时不显示常用商家');

select pg_temp.act(9);
select is(
  (select count(*)::integer from public.transaction_record_import_source where ledger_id = pg_temp.u(1)),
  0, '账本外的人读不到导入来源');

reset role;
-- 逐行跑 RLS 会让常用商家查询变慢（#1356），重写函数时不能丢掉 security definer。
select ok((select prosecdef from pg_proc
  where oid = 'public.load_frequent_transaction_merchants(uuid,integer)'::regprocedure),
  '常用商家查询为 security definer');
select ok((select prosecdef from pg_proc
  where oid = 'public.load_merchant_entry_history(uuid,uuid,integer)'::regprocedure),
  '商家历史查询为 security definer');
select * from finish();
rollback;
