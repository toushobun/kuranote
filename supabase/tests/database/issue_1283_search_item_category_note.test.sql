-- #1283：小票里任一条明细的分类名（含大分类名）或明细备注命中，就列出整张小票，月份合计同样计入。
begin;
set local search_path = public, extensions;
select no_plan();

-- 大分类「1283母婴」下的小分类「1283尿不湿」，另有一个已删除的小分类。
insert into public.category (id, ledger_id, parent_id, type, name, sort_order, created_by, updated_by)
values
    ('12832000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032', null,
     'expense', '1283母婴', 900,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12832000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
     '12832000-0000-4000-8000-000000000001', 'expense', '1283尿不湿', 0,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12832000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000032',
     '12832000-0000-4000-8000-000000000001', 'expense', '1283已删奶粉', 1,
     '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

-- 1：第二条明细是尿不湿；2：第三条明细是已删除分类；3：记录有备注，第二条明细备注是关键词；4：无关小票。
insert into public.transaction_record (
    id, ledger_id, type, status, transaction_at, merchant_id,
    note, created_by, updated_by
)
values
    ('12832100-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-04-05 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     null, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12832100-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-04-06 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     null, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12832100-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-04-07 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     '1283整单备注', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
    ('12832100-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000032',
     'normal', 'active', '2099-04-08 00:00:00+00', '00000000-0000-4000-8000-000000001001',
     null, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

select tests.insert_normal_transaction_items(jsonb_agg(jsonb_build_object(
    'id', ('12832200-0000-4000-8000-' || lpad((record_seq * 10 + item_seq)::text, 12, '0')),
    'ledger_id', '00000000-0000-4000-8000-000000000032',
    'transaction_record_id', ('12832100-0000-4000-8000-' || lpad(record_seq::text, 12, '0')),
    'account_id', '00000000-0000-4000-8000-000000000043',
    'category_id', category_id,
    'amount', amount,
    'note', note,
    'sort_order', item_seq,
    'created_by', '00000000-0000-4000-8000-000000000031',
    'updated_by', '00000000-0000-4000-8000-000000000031'
)))
from (values
    (1, 0, '00000000-0000-4000-8000-000000005021', 100, null),
    (1, 1, '12832000-0000-4000-8000-000000000002', 200, null),
    (2, 0, '00000000-0000-4000-8000-000000005021', 300, null),
    (2, 1, '00000000-0000-4000-8000-000000005021', 400, null),
    (2, 2, '12832000-0000-4000-8000-000000000003', 500, null),
    (3, 0, '00000000-0000-4000-8000-000000005021', 600, '1283首条备注'),
    (3, 1, '00000000-0000-4000-8000-000000005021', 700, '1283第二条备注'),
    (4, 0, '00000000-0000-4000-8000-000000005021', 800, null)
) item(record_seq, item_seq, category_id, amount, note);

-- 记账后才删除分类，模拟旧记录挂着已删除分类。
update public.category
set is_archived = true, archived_at = now(), archived_by = '00000000-0000-4000-8000-000000000031'
where id = '12832000-0000-4000-8000-000000000003';

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}', true);

create temp table item_search(term text, record_ids text[]) on commit drop;
insert into item_search
select term, (
    select coalesce(array_agg(entry->>'recordId' order by entry->>'recordId'), '{}')
    from jsonb_array_elements(public.load_filtered_transaction_page(
      p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
      p_scope => 'records',
      p_query => term,
      p_limit => 100
    )->'entries') entry
    where entry->>'recordId' like '12832100-%'
)
from unnest(array['1283尿不湿', '尿不湿', '1283母婴', '1283已删奶粉', '1283第二条备注', '1283首条备注', '1283整单备注']) term;

select is((select record_ids from item_search where term = '1283尿不湿'),
  array['12832100-0000-4000-8000-000000000001'], '第二条明细的小分类名命中整张小票');
select is((select record_ids from item_search where term = '尿不湿'),
  array['12832100-0000-4000-8000-000000000001'], '小分类名部分匹配也能命中');
select is((select record_ids from item_search where term = '1283母婴'),
  array['12832100-0000-4000-8000-000000000001', '12832100-0000-4000-8000-000000000002'],
  '大分类名命中其下所有小分类的小票');
select is((select record_ids from item_search where term = '1283已删奶粉'),
  array['12832100-0000-4000-8000-000000000002'], '已删除分类的旧记录仍能按分类名搜到');
select is((select record_ids from item_search where term = '1283第二条备注'),
  array['12832100-0000-4000-8000-000000000003'], '记录有备注时第二条明细的备注也能命中');
select is((select record_ids from item_search where term = '1283首条备注'),
  array['12832100-0000-4000-8000-000000000003'], '记录有备注时首条明细的备注也能命中');
select is((select record_ids from item_search where term = '1283整单备注'),
  array['12832100-0000-4000-8000-000000000003'], '记录备注照常命中');

select results_eq(
  $$select group_key, transaction_count, expense
    from public.load_transaction_group_summaries_with_special_status(
      p_ledger_id => '00000000-0000-4000-8000-000000000032'::uuid,
      p_group_by => 'month',
      p_date_start => '2099-04-01 00:00:00+09'::timestamptz,
      p_query => '1283尿不湿',
      p_limit => 100)
    order by group_key$$,
  $$values ('2099-04'::text, 1, 300::numeric)$$,
  '月份合计按整张小票计入明细命中的记录');

select * from finish();
rollback;
