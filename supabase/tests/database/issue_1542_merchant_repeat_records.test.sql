-- #1542 再记一笔：读出自己在商家亲手记的普通支出记录（近 N 个月），新的在前。
begin;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('7e5c0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.s(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.act(n integer) returns text language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', pg_temp.s(n), 'role', 'authenticated')::text, true)
$$;

-- 独立账本：用户 31 是所有者，用户 34 是管理员。
insert into public.ledger(id, name, base_currency, owner_user_id, created_by, updated_by)
values(pg_temp.u(1), '再记一笔测试账本', 'JPY', pg_temp.s(31), pg_temp.s(31), pg_temp.s(31));
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.s(31), 'owner', 'active', now(), pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(1), pg_temp.s(34), 'admin', 'active', now(), pg_temp.s(31), pg_temp.s(31));
insert into public.account(id, ledger_id, name, type, currency, created_by, updated_by)
values (pg_temp.u(2), pg_temp.u(1), '现金', 'cash', 'JPY', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, icon_name, created_by, updated_by)
values (pg_temp.u(4), pg_temp.u(1), null, 'expense', '母婴', 'baby', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(7), pg_temp.u(1), null, 'income', '收入', 'income', pg_temp.s(31), pg_temp.s(31));
insert into public.category(id, ledger_id, parent_id, type, name, icon_name, created_by, updated_by)
values (pg_temp.u(5), pg_temp.u(1), pg_temp.u(4), 'expense', '纸尿裤', 'diaper', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(6), pg_temp.u(1), pg_temp.u(4), 'expense', '奶粉', 'baby-formula', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(8), pg_temp.u(1), pg_temp.u(7), 'income', '奖金', 'bonus', pg_temp.s(31), pg_temp.s(31));
insert into public.merchant(id, ledger_id, name, created_by, updated_by)
values (pg_temp.u(11), pg_temp.u(1), 'Amazon', pg_temp.s(31), pg_temp.s(31)),
       (pg_temp.u(12), pg_temp.u(1), '别的商家', pg_temp.s(31), pg_temp.s(31));

-- 一笔记录：p_days_ago 天前，明细为 (分类, 金额, 备注) 数组。
create function pg_temp.add_record(n integer, merchant integer, author integer, p_days_ago integer, items jsonb)
returns void language plpgsql as $$
begin
  insert into public.transaction_record(id, ledger_id, type, transaction_at, merchant_id, created_by, updated_by)
  values(pg_temp.u(n), pg_temp.u(1), 'normal', now() - p_days_ago * interval '1 day',
    pg_temp.u(merchant), pg_temp.s(author), pg_temp.s(author));
  perform tests.insert_normal_transaction_items((
    select jsonb_agg(jsonb_build_object(
      'id', pg_temp.u(n * 10 + ord::integer), 'ledger_id', pg_temp.u(1), 'transaction_record_id', pg_temp.u(n),
      'account_id', pg_temp.u(2), 'category_id', pg_temp.u((item->>0)::integer),
      'amount', (item->>1)::numeric, 'note', item->>2, 'sort_order', ord,
      'created_by', pg_temp.s(author), 'updated_by', pg_temp.s(author)
    ))
    from jsonb_array_elements(items) with ordinality as t(item, ord)
  ));
end;
$$;

select pg_temp.add_record(101, 11, 31, 5, '[[5, 3280, " 纸尿裤 "]]');
select pg_temp.add_record(102, 11, 31, 20, '[[6, 2680, ""], [5, 1000, null]]');
-- 4 个月前：近 3 个月不算，近 1 年算。
select pg_temp.add_record(103, 11, 31, 120, '[[5, 2980, "纸尿裤"]]');
-- 管理员记的、含收入明细的、别的商家的都不算。
select pg_temp.add_record(104, 11, 34, 3, '[[5, 3000, "纸尿裤"]]');
select pg_temp.add_record(105, 11, 31, 2, '[[5, 500, null], [8, 100, null]]');
select pg_temp.add_record(106, 12, 31, 1, '[[5, 800, null]]');
-- 导入的记录不算。
select pg_temp.add_record(107, 11, 31, 1, '[[5, 900, null]]');
insert into public.transaction_record_import_source(transaction_record_id, ledger_id, source)
values (pg_temp.u(107), pg_temp.u(1), 'suishouji');

set local role authenticated;
select pg_temp.act(31);

select is(
  (select jsonb_agg(r->>'id') from jsonb_array_elements(
    public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 3, 100)) r),
  jsonb_build_array(pg_temp.u(101)::text, pg_temp.u(102)::text),
  '近 3 个月只列自己亲手记的普通支出记录，新的在前');
select is(
  (select jsonb_agg(r->>'id') from jsonb_array_elements(
    public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 12, 100)) r),
  jsonb_build_array(pg_temp.u(101)::text, pg_temp.u(102)::text, pg_temp.u(103)::text),
  '近 1 年包含 4 个月前的记录');
select is(
  jsonb_array_length(public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 12, 1)),
  1, '上限生效');
select is(
  (public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 3, 100)->0) - 'transactionAt',
  jsonb_build_object(
    'id', pg_temp.u(101), 'amount', '3280', 'currency', 'JPY',
    'items', jsonb_build_array(jsonb_build_object(
      'categoryId', pg_temp.u(5), 'categoryName', '纸尿裤', 'categoryIconName', 'diaper',
      'parentCategoryName', '母婴', 'note', '纸尿裤'))),
  '返回付款合计、币种与明细（备注去掉前后空格）');
select is(
  public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 3, 100)->1->'items',
  jsonb_build_array(
    jsonb_build_object('categoryId', pg_temp.u(6), 'categoryName', '奶粉', 'categoryIconName', 'baby-formula',
      'parentCategoryName', '母婴', 'note', null),
    jsonb_build_object('categoryId', pg_temp.u(5), 'categoryName', '纸尿裤', 'categoryIconName', 'diaper',
      'parentCategoryName', '母婴', 'note', null)),
  '多个明细按顺序返回，空备注为 null');

select pg_temp.act(34);
select is(
  (select jsonb_agg(r->>'id') from jsonb_array_elements(
    public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 3, 100)) r),
  jsonb_build_array(pg_temp.u(104)::text), '管理员只看自己记的');

select pg_temp.act(99);
select is(
  public.load_merchant_repeat_records(pg_temp.u(1), pg_temp.u(11), 12, 100), '[]'::jsonb,
  '不是账本成员时返回空');

reset role;
select ok(
  not has_function_privilege('anon', 'public.load_merchant_repeat_records(uuid,uuid,integer,integer)', 'execute'),
  'anon 不能调用');

select * from finish();
rollback;
