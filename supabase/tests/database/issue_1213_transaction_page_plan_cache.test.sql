-- #1213：列表搜索 / 候选分页函数改为 plpgsql 并强制通用计划，同一连接内只规划一次。
begin;
set local search_path = public, extensions;
select plan(3);

select is(
    (select l.lanname::text
       from pg_proc p
       join pg_language l on l.oid = p.prolang
      where p.oid = 'public.load_filtered_transaction_page(uuid, text, text, uuid, text[], boolean, integer, integer, uuid, text, date)'::regprocedure),
    'plpgsql',
    'load_filtered_transaction_page 使用 plpgsql（缓存执行计划）'
);

select ok(
    (select 'plan_cache_mode=force_generic_plan' = any(p.proconfig)
       from pg_proc p
      where p.oid = 'public.load_filtered_transaction_page(uuid, text, text, uuid, text[], boolean, integer, integer, uuid, text, date)'::regprocedure),
    '强制使用通用计划，避免每次按参数重新规划'
);

select ok(
    has_function_privilege(
        'authenticated',
        'public.load_filtered_transaction_page(uuid, text, text, uuid, text[], boolean, integer, integer, uuid, text, date)',
        'execute'
    ),
    '仍对 authenticated 开放'
);

select * from finish();
rollback;
