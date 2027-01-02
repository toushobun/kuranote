begin;

set local search_path = public, extensions;

select plan(8);

-- 没有请求头（测试、种子数据、后台任务）时按简体中文。
select is(public.request_locale(), 'zh-CN', '没有 x-app-locale 请求头时为简体中文');
select is(
    (select name from public.ledger_default_categories() where parent_name is null order by sort_order limit 1),
    '工资收入',
    '默认分类按简体中文'
);

select set_config('request.headers', '{"x-app-locale":"ja"}', true);
select is(public.request_locale(), 'ja', '按请求头取日语');
select is(
    (select count(*)::integer from public.ledger_default_categories() where parent_name is null),
    12,
    '日语默认大分类数量不变'
);
select is(
    (
        select count(*)::integer
        from public.ledger_default_categories() child
        join public.ledger_default_categories() root
          on root.parent_name is null
         and root.category_type = child.category_type
         and root.name = child.parent_name
        where child.parent_name is not null
    ),
    87,
    '日语小分类都能按名字挂到同一语言的大分类下'
);
select is(
    (select parent_name from public.ledger_default_categories() where name = '電車・バス'),
    '交通',
    '小分类的 parent_name 也是日语'
);

select set_config('request.headers', '{"x-app-locale":"en"}', true);
select is(
    (select name from public.ledger_default_categories() where parent_name is null order by sort_order limit 1),
    'Salary',
    '英语默认分类'
);

select set_config('request.headers', '{"x-app-locale":"fr"}', true);
select is(public.request_locale(), 'zh-CN', '不支持的语言按简体中文');

select * from finish();

rollback;
