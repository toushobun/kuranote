-- #1251 时间分组由分组汇总函数汇总：分组键与 TS 一致，口径与成员分组相同。
begin;
set local search_path = public, extensions;
select no_plan();

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}', true);

select is(public.transaction_time_group_key('year', '2026-12-31 15:30:00+00'), '2027',
  '年分组按东京日期（UTC 12/31 15:30 已是东京 1/1）');
select is(public.transaction_time_group_key('quarter', '2026-05-10 00:00:00+00'), '2026-Q2',
  '季度分组键');
select is(public.transaction_time_group_key('month', '2026-07-31 15:00:00+00'), '2026-08',
  '月分组按东京日期');
select is(public.transaction_time_group_key('week', '2026-12-20 03:00:00+00'), '2026-12-14',
  '周分组从周一开始（2026-12-20 是周日）');
select is(public.transaction_time_group_key('day', '2026-12-20 16:00:00+00'), '2026-12-21',
  '日分组按东京日期');

select is(public.exchange_rate_on('JPY', 'JPY', '2026-12-21'), 1::numeric,
  '同币种汇率为 1');
select is(public.exchange_rate_on(null, 'JPY', '2026-12-21'), null::numeric,
  '币种缺失时汇率为空');

create temp table month_groups on commit drop as
select * from public.load_transaction_group_summaries_with_special_status(
  p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
  p_group_by => 'month',
  p_limit => 1000);

select ok((select count(*) from month_groups) > 1, '种子数据有多个月份');
select is(
  (select count(*) from month_groups m
   where m.group_id <> 'month:' || m.group_key
      or m.group_key !~ '^\d{4}-\d{2}$'),
  0::bigint, '月分组 ID 与键的格式');
select ok(
  (select bool_and(m.latest_transaction_at >= coalesce(n.latest_transaction_at, '-infinity'))
   from (select *, row_number() over () rn from month_groups) m
   left join (select *, row_number() over () rn from month_groups) n on n.rn = m.rn + 1),
  '月分组按最新记录时间倒序');

-- 每个月的合计与同一月份内按成员分组的合计相同（记录级先抵消的口径一致）。
select is(
  (select count(*) from month_groups m
   cross join lateral (
     select coalesce(sum(x.income), 0) income,
            coalesce(sum(x.expense), 0) expense,
            coalesce(sum(x.transaction_count), 0) transaction_count
     from public.load_transaction_group_summaries_with_special_status(
       p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
       p_group_by => 'member',
       p_limit => 1000,
       p_date_start => to_date(m.group_key, 'YYYY-MM')::timestamp at time zone 'Asia/Tokyo',
       p_date_end => (to_date(m.group_key, 'YYYY-MM') + interval '1 month')::timestamp at time zone 'Asia/Tokyo'
     ) x
   ) member_total
   where m.income <> member_total.income
      or m.expense <> member_total.expense
      or m.transaction_count <> member_total.transaction_count),
  0::bigint, '月合计与同月成员分组合计一致');

select is(
  (select count(*) from public.load_transaction_group_summaries_with_special_status(
    p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
    p_group_by => 'month', p_offset => 0, p_limit => 2)),
  2::bigint, '时间分组可分页');

select * from finish();
rollback;
