-- #1283：明细搜索的商家名匹配正式名与所有未归档别名，月份合计同样计入。
begin;
set local search_path = public, extensions;
select no_plan();

-- 商家显示名是首选别名「1283显示名」，正式名「1283正式名」，另有普通别名与已归档别名。
insert into public.merchant (id, ledger_id, name, sort_order, created_by, updated_by)
values (
    '12830000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000032',
    '1283正式名', 0,
    '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

insert into public.merchant_alias (
    merchant_id, alias, is_preferred, is_archived, archived_at, archived_by,
    sort_order, created_by, updated_by
)
values
    ('12830000-0000-4000-8000-000000000101', '1283显示名', true, false, null, null, 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12830000-0000-4000-8000-000000000101', '1283普通别名', false, false, null, null, 1,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12830000-0000-4000-8000-000000000101', '1283归档别名', false, true, now(),
     '00000000-0000-4000-8000-000000000031', 2,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    note, created_by, updated_by
)
values
    ('12830000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-03-05 00:00:00+00', '12830000-0000-4000-8000-000000000101',
     null, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12830000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-03-06 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     null, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

select tests.insert_normal_transaction_items(jsonb_agg(item))
from (
    select
        ('12831000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as id,
        '00000000-0000-4000-8000-000000000032'::uuid as ledger_id,
        ('12830000-0000-4000-8000-' || lpad(seq::text, 12, '0'))::uuid as transaction_record_id,
        '00000000-0000-4000-8000-000000000043'::uuid as account_id,
        '00000000-0000-4000-8000-000000005021'::uuid as category_id,
        (seq * 100)::numeric as amount,
        0 as sort_order,
        '00000000-0000-4000-8000-000000000031'::uuid as created_by,
        '00000000-0000-4000-8000-000000000031'::uuid as updated_by
    from generate_series(1, 2) seq
) item;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}', true);

create temp table alias_search(term text, record_ids text[]) on commit drop;
insert into alias_search
select term, (
    select coalesce(array_agg(entry->>'recordId' order by entry->>'recordId'), '{}')
    from jsonb_array_elements(public.load_filtered_transaction_page(
      p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
      p_scope => 'records',
      p_query => term,
      p_limit => 100
    )->'entries') entry
    where entry->>'recordId' like '12830000-%'
)
from unnest(array['1283显示名', '1283正式名', '1283普通', '1283归档别名']) term;

select is((select record_ids from alias_search where term = '1283显示名'),
  array['12830000-0000-4000-8000-000000000001'], '显示名（首选别名）照常命中');
select is((select record_ids from alias_search where term = '1283正式名'),
  array['12830000-0000-4000-8000-000000000001'], '设置了显示名后正式名也能命中');
select is((select record_ids from alias_search where term = '1283普通'),
  array['12830000-0000-4000-8000-000000000001'], '非首选别名部分匹配也能命中');
select is((select record_ids from alias_search where term = '1283归档别名'),
  '{}'::text[], '已归档别名不命中');

select results_eq(
  $$select group_key, transaction_count, expense
    from public.load_transaction_group_summaries_with_special_status(
      p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
      p_group_by => 'month',
      p_date_start => '2099-03-01 00:00:00+09'::timestamptz,
      p_query => '1283普通别名',
      p_limit => 100)
    order by group_key$$,
  $$values ('2099-03'::text, 1, 100::numeric)$$,
  '月份合计同样计入别名命中的记录');

select * from finish();
rollback;
