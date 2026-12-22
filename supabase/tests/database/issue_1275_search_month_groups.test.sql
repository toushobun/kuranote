-- #1275：明细搜索按月份分组。月份合计只汇总命中搜索词的记录，分组内流水只读取该月。
begin;
set local search_path = public, extensions;
select no_plan();

-- 东京时间 2099-01 两条命中、2099-02 一条命中；2099-01 另有一条不命中的记录。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    note, created_by, updated_by
)
values
    ('12750000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-01-05 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     '1275搜索甲', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    -- UTC 1/31 16:00 是东京 2/1，归入 2 月。
    ('12750000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-01-31 16:00:00+00', '00000000-0000-4000-8000-000000001001',
     '1275搜索乙', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12750000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-01-10 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     '1275搜索丙', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12750000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-01-20 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     '1275不命中', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
    select
        ('12751000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as id,
        '00000000-0000-4000-8000-000000000032'::uuid as ledger_id,
        ('12750000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as transaction_record_id,
        '00000000-0000-4000-8000-000000000043'::uuid as account_id,
        '00000000-0000-4000-8000-000000005021'::uuid as category_id,
        (seq * 100)::numeric as amount,
        0 as sort_order,
        '00000000-0000-4000-8000-000000000031'::uuid as created_by,
        '00000000-0000-4000-8000-000000000031'::uuid as updated_by
    from generate_series(1, 4) seq
) item;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}', true);

create temp table search_groups on commit drop as
select * from public.load_transaction_group_summaries_with_special_status(
  p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
  p_group_by => 'month',
  p_date_start => '2099-01-01 00:00:00+09'::timestamptz,
  p_query => '1275搜索',
  p_limit => 100);

select results_eq(
  'select group_key, transaction_count, expense from search_groups order by group_key',
  $$values ('2099-01'::text, 2, 400::numeric), ('2099-02'::text, 1, 200::numeric)$$,
  '月份合计只汇总命中搜索词的记录（按东京月份）');

select results_eq(
  $$select group_key, transaction_count, expense
    from public.load_transaction_group_summaries_with_special_status(
      p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
      p_group_by => 'month',
      p_date_start => '2099-01-01 00:00:00+09'::timestamptz,
      p_limit => 100)
    order by group_key$$,
  $$values ('2099-01'::text, 3, 800::numeric), ('2099-02'::text, 1, 200::numeric)$$,
  '不传搜索词时照常汇总全部记录');

select is(
  (select array_agg(entry->>'recordId' order by ordinality)
   from jsonb_array_elements(public.load_filtered_transaction_page(
     p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
     p_scope => 'records',
     p_query => '1275搜索',
     p_month => '2099-01-01'::date
   )->'entries') with ordinality as e(entry, ordinality)),
  array['12750000-0000-4000-8000-000000000003', '12750000-0000-4000-8000-000000000001'],
  '记录搜索指定月份时只返回该月命中的流水（新到旧）');

select is(
  (public.load_filtered_transaction_page(
     p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
     p_scope => 'records',
     p_query => '1275搜索',
     p_month => '2099-02-01'::date
   )->>'totalCount')::integer,
  1,
  '月份内的命中条数');

select is(
  (public.load_filtered_transaction_page(
     p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
     p_scope => 'records',
     p_query => '1275搜索'
   )->>'totalCount')::integer,
  3,
  '不指定月份时返回全部命中');

-- 非成员读不到任何分组。
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000099","role":"authenticated"}', true);
select is(
  (select count(*) from public.load_transaction_group_summaries_with_special_status(
    p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
    p_group_by => 'month',
    p_query => '1275搜索')),
  0::bigint,
  '非账本成员读不到搜索分组');

select * from finish();
rollback;
