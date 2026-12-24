begin;

set local search_path = public, extensions;
select plan(10);

select has_function(
    'public', 'create_merchant_with_tags',
    array['uuid', 'text', 'text', 'text', 'text', 'uuid[]', 'text[]', 'text'],
    '新增商家 RPC 同时接受别名与显示名'
);
select hasnt_function(
    'public', 'create_merchant_with_tags',
    array['uuid', 'text', 'text', 'text', 'text', 'uuid[]'],
    '旧的 6 参数版本已删除（原有调用经默认值继续可用）'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000031', true);

create temporary table created_merchant (id uuid) on commit drop;

select lives_ok(
    $$
    insert into created_merchant
    select public.create_merchant_with_tags(
        '00000000-0000-4000-8000-000000000032',
        '新增别名商家', null, null, null, '{}'::uuid[],
        array['别名甲', ' 别名乙 '], '别名乙'
    )
    $$,
    '新增商家时一起写入别名并选择显示名'
);
select is(
    (select array_agg(alias order by alias collate "C") from public.merchant_alias
      where merchant_id = (select id from created_merchant) and not is_archived),
    array['别名乙', '别名甲'],
    '别名去掉首尾空格后写入'
);
select is(
    (select alias from public.merchant_alias
      where merchant_id = (select id from created_merchant) and is_preferred),
    '别名乙', '选中的别名成为显示名'
);

select lives_ok(
    $$
    select public.create_merchant_with_tags(
        p_ledger_id => '00000000-0000-4000-8000-000000000032',
        p_name => '不带别名商家',
        p_website_url => null,
        p_icon_url => null,
        p_note => null,
        p_tag_ids => '{}'::uuid[]
    )
    $$,
    '原有不带别名的调用不受影响'
);
select is(
    (select count(*)::integer from public.merchant_alias ma
       join public.merchant m on m.id = ma.merchant_id
      where m.name = '不带别名商家'),
    0, '不带别名时不写入别名'
);

select throws_ok(
    $$
    select public.create_merchant_with_tags(
        '00000000-0000-4000-8000-000000000032',
        '同名别名商家', null, null, null, '{}'::uuid[],
        array['同名别名商家'], null
    )
    $$,
    '22023', 'merchant_alias_invalid',
    '别名与正式名相同会拒绝整个新增'
);
select throws_ok(
    $$
    select public.create_merchant_with_tags(
        '00000000-0000-4000-8000-000000000032',
        '显示名不在别名里', null, null, null, '{}'::uuid[],
        array['别名甲'], '别名丙'
    )
    $$,
    '22023', 'merchant_preferred_invalid',
    '显示名必须是新增的别名之一'
);
select is(
    (select count(*)::integer from public.merchant
      where name in ('同名别名商家', '显示名不在别名里')),
    0, '别名不合法时商家也不新增'
);

reset role;
select * from finish();
rollback;
