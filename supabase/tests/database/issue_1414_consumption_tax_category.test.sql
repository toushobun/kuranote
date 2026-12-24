-- #1414：系统分类「税费」（支出大分类，记外税小票的消费税差额）。
begin;

set local search_path = public, extensions;

select plan(5);

select is(
  (select format('%s/%s/%s', type, name, coalesce(parent_id::text, 'root'))
     from public.category
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and system_key = 'consumption_tax'),
  'expense/税费/root',
  '账本初始化时建好支出大分类「税费」'
);

select throws_ok(
  $$update public.category set name = '消费税'
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and system_key = 'consumption_tax'$$,
  '22023', 'category_system_locked',
  '「税费」禁止改名'
);

select throws_ok(
  $$insert into public.category (ledger_id, parent_id, type, name)
    select ledger_id, id, 'expense', '外税 8%'
    from public.category
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and system_key = 'consumption_tax'$$,
  '22023', 'category_system_parent_locked',
  '「税费」下禁止新增小分类'
);

select throws_ok(
  $$insert into public.category (ledger_id, parent_id, type, name)
    values ('00000000-0000-4000-8000-000000000032', null, 'expense', '税费')$$,
  '22023', 'category_name_reserved',
  '新建分类不允许占用「税费」'
);

select throws_ok(
  $$delete from public.category
    where ledger_id = '00000000-0000-4000-8000-000000000032'
      and system_key = 'consumption_tax'$$,
  '22023', 'category_system_locked',
  '「税费」禁止删除'
);

select * from finish();
rollback;
