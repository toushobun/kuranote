-- 经 API 令牌（成员的 AI）记下 / 修改的记录由触发器按 JWT 自动标记，客户端改不了；
-- AI 代记的记录不算「亲手记的」。
begin;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('7e5c0000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
create function pg_temp.s(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;
-- p_token 为 null 时是网页登录；否则是令牌签发的 JWT。
create function pg_temp.act(n integer, p_token uuid default null) returns text language sql as $$
  select set_config('request.jwt.claims',
    (jsonb_build_object('sub', pg_temp.s(n), 'role', 'authenticated')
      || case when p_token is null then '{}'::jsonb
              else jsonb_build_object('api_token_id', p_token) end)::text, true)
$$;

insert into public.ledger(id, name, base_currency, owner_user_id, created_by, updated_by)
values(pg_temp.u(1), 'AI 代记测试账本', 'JPY', pg_temp.s(31), pg_temp.s(31), pg_temp.s(31));
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values (pg_temp.u(1), pg_temp.s(31), 'owner', 'active', now(), pg_temp.s(31), pg_temp.s(31));
insert into public.api_token(id, user_id, ledger_id, name, token_hash, token_prefix, can_write)
values (pg_temp.u(9), pg_temp.s(31), pg_temp.u(1), 'AI', repeat('e', 64), 'kn_eeeee', true);

set local role authenticated;

select diag('新增');
select pg_temp.act(31, pg_temp.u(9));
insert into public.transaction_record(id, ledger_id, type, transaction_at, created_by, updated_by)
values (pg_temp.u(11), pg_temp.u(1), 'normal', now(), pg_temp.s(31), pg_temp.s(31));
select is(
  (select array[created_via_api_token, updated_via_api_token]
   from public.transaction_record where id = pg_temp.u(11)),
  array[true, true], '经令牌新增的记录标为 AI 记下');

select pg_temp.act(31);
insert into public.transaction_record(id, ledger_id, type, transaction_at, created_by, updated_by,
  created_via_api_token, updated_via_api_token)
values (pg_temp.u(12), pg_temp.u(1), 'normal', now(), pg_temp.s(31), pg_temp.s(31), true, true);
select is(
  (select array[created_via_api_token, updated_via_api_token]
   from public.transaction_record where id = pg_temp.u(12)),
  array[false, false], '网页新增时客户端传 true 也不算');

select diag('记账习惯');
select is(public.entry_habit_tier(pg_temp.u(11), pg_temp.s(31)), null::integer,
  'AI 代记的不算亲手记');
select is(public.entry_habit_tier(pg_temp.u(12), pg_temp.s(31)), 1,
  '网页亲手记的照常算');

select diag('修改');
update public.transaction_record
set note = '自己改', updated_by = pg_temp.s(31), created_via_api_token = false
where id = pg_temp.u(11);
select is(
  (select array[created_via_api_token, updated_via_api_token]
   from public.transaction_record where id = pg_temp.u(11)),
  array[true, false], '网页修改：最后修改不是 AI，记下的标记不变');

select pg_temp.act(31, pg_temp.u(9));
update public.transaction_record
set note = 'AI 改', updated_by = pg_temp.s(31)
where id = pg_temp.u(12);
select is(
  (select array[created_via_api_token, updated_via_api_token]
   from public.transaction_record where id = pg_temp.u(12)),
  array[false, true], '经令牌修改：最后修改标为 AI');

select pg_temp.act(31);
update public.transaction_record
set note = '又自己改', updated_by = pg_temp.s(31), updated_via_api_token = true, created_via_api_token = true
where id = pg_temp.u(12);
select is(
  (select array[created_via_api_token, updated_via_api_token]
   from public.transaction_record where id = pg_temp.u(12)),
  array[false, false], '网页再改：最后修改不是 AI，客户端传 true 也不算');

select pg_temp.act(31, pg_temp.u(9));
update public.transaction_record set note = 'AI 再改', updated_by = pg_temp.s(31)
where id = pg_temp.u(11);
reset role;
select set_config('request.jwt.claims', '', true);
update public.transaction_record set note = '系统更新' where id = pg_temp.u(11);
select is(
  (select updated_via_api_token from public.transaction_record where id = pg_temp.u(11)),
  true, '没有登录用户的更新（系统任务）保持原样');

select * from finish();
rollback;
