-- #1352：首页问候语用的本人记账时间——只看自己亲手记的有效记录，导入的、已删除的、别人记的都不算。
begin;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('7e5b1352-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.s(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.act(n integer) returns text language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', pg_temp.s(n), 'role', 'authenticated')::text, true)
$$;

insert into public.ledger(id, name, base_currency, owner_user_id, created_by, updated_by)
values(pg_temp.u(1), '问候语测试账本', 'JPY', pg_temp.s(37), pg_temp.s(37), pg_temp.s(37));
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.s(37), 'owner', 'active', now(), pg_temp.s(37), pg_temp.s(37)),
       (pg_temp.u(1), pg_temp.s(34), 'admin', 'active', now(), pg_temp.s(37), pg_temp.s(37));

-- 记录 n：created_at = 2099-01-01 + n 天。
create function pg_temp.add_record(n integer, author integer) returns void language sql as $$
  insert into public.transaction_record(id, ledger_id, type, transaction_at, created_by, updated_by, created_at)
  values(pg_temp.u(n), pg_temp.u(1), 'transfer', '2099-01-01'::timestamptz,
    pg_temp.s(author), pg_temp.s(author), '2099-01-01'::timestamptz + n * interval '1 day');
$$;

select pg_temp.add_record(10, 37);
select pg_temp.add_record(20, 37);
-- 更早的已删除记录、更晚的导入记录与别人记的记录都不算。
select pg_temp.add_record(5, 37);
update public.transaction_record set status = 'deleted', deleted_at = now(), deleted_by = pg_temp.s(37)
where id = pg_temp.u(5);
select pg_temp.add_record(30, 37);
select pg_temp.add_record(40, 34);
insert into public.import_job(id, ledger_id, created_by, source, file_name, status)
values (pg_temp.u(90), pg_temp.u(1), pg_temp.s(37), 'suishouji', 'a.xlsx', 'running');
insert into public.import_job_unit(job_id, seq, unit) values (pg_temp.u(90), 0, '{}'::jsonb);
-- 导入写回记录 ID 时由触发器记为导入。
update public.import_job_unit set status = 'succeeded', transaction_record_id = pg_temp.u(30)
where job_id = pg_temp.u(90);

set local role authenticated;

select pg_temp.act(37);
select is(
  (select row(first_created_at, last_created_at)::text from public.get_own_entry_time_span()),
  row('2099-01-01'::timestamptz + interval '10 days', '2099-01-01'::timestamptz + interval '20 days')::text,
  '只看自己亲手记的有效记录');

select pg_temp.act(34);
select is(
  (select last_created_at from public.get_own_entry_time_span()),
  '2099-01-01'::timestamptz + interval '40 days',
  '管理员只看自己记的');

select pg_temp.act(35);
select is(
  (select row(first_created_at, last_created_at)::text from public.get_own_entry_time_span()),
  row(null::timestamptz, null::timestamptz)::text,
  '没有记过时两个时间都是 null');

reset role;
select diag('问候语偏好');
select is(
  (select row(home_greeting_enabled, home_greeting_holiday_countries)::text from public.app_user where id = pg_temp.s(37)),
  row(true, array['CN']::text[])::text,
  '默认启用、节日只选中国');
select throws_ok(
  format('update public.app_user set home_greeting_holiday_countries = array[%L] where id = %L', 'KR', pg_temp.s(37)),
  '23514', null, '只能选中国、日本、美国');

select * from finish();
rollback;
