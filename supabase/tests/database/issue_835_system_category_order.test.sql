-- #835 追加：系统分类只读、排在最后；排序只处理用户自己的分类。
begin;

set local search_path = public, extensions;
select plan(6);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table expense_roots on commit drop as
select id, system_key, sort_order
from public.category
where ledger_id = '00000000-0000-4000-8000-000000000032'
  and type = 'expense' and parent_id is null and is_archived = false;

select ok(
    (select min(sort_order) from expense_roots where system_key is not null)
      > (select max(sort_order) from expense_roots where system_key is null),
    '系统大分类排在用户大分类后面'
);

select throws_ok(
    $$select public.reorder_categories(
        '00000000-0000-4000-8000-000000000032', 'expense', null,
        (select array_agg(id order by sort_order desc) from expense_roots)
    )$$,
    '22023',
    null,
    '排序里带上系统分类会被拒绝'
);

select lives_ok(
    $$select public.reorder_categories(
        '00000000-0000-4000-8000-000000000032', 'expense', null,
        (select array_agg(id order by sort_order desc)
           from expense_roots where system_key is null)
    )$$,
    '只提交用户自己的大分类可以排序'
);

select ok(
    (select bool_and(c.sort_order = r.sort_order)
       from public.category c join expense_roots r on r.id = c.id
      where r.system_key is not null),
    '排序后系统分类的排序号不变'
);

reset role;

select throws_ok(
    $$update public.category set sort_order = 1
       where ledger_id = '00000000-0000-4000-8000-000000000032'
         and system_key = 'consumption_tax'$$,
    '22023',
    'category_system_locked',
    '系统分类的排序不能直接改'
);

select is(
    (select sort_order from public.category
      where ledger_id = '00000000-0000-4000-8000-000000000032'
        and system_key = 'special_income'),
    99999,
    '「特殊收入」也排在收入分类最后'
);

select * from finish();
rollback;
