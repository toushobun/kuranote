-- #1237：合并两个已有商家。
begin;

set local search_path = public, extensions;
select plan(20);

insert into public.merchant (id, ledger_id, name, note, website_url, sort_order, created_by, updated_by)
values
('12370000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
 '西松屋1', '旧备注', 'https://old.example.com/', 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
 '西松屋', '常去的店', 'https://www.24028.jp/', 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000032',
 'Lawson', null, null, 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000032',
 'ローソン', null, null, 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

insert into public.merchant_alias (merchant_id, alias, is_preferred, created_by, updated_by)
values
('12370000-0000-4000-8000-000000000001', 'にしまつや', true,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000001', 'Nishimatsuya', false,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000002', 'NISHIMATSUYA', false,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000004', 'Lawson', false,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table merge_record_ids (id uuid not null, label text not null);

insert into merge_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-01 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005021')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '12370000-0000-4000-8000-000000000001', '#1237 被合并'
), 'source';
insert into merge_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-02 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 200, 'categoryId', '00000000-0000-4000-8000-000000005021')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '12370000-0000-4000-8000-000000000002', '#1237 目标'
), 'target';

select is(
    (select record_count from public.list_merchant_record_counts('00000000-0000-4000-8000-000000000032')
     where merchant_id = '12370000-0000-4000-8000-000000000001'),
    1, '可以读取各商家的有效记录笔数'
);

select throws_ok(
    $$select public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000001', '12370000-0000-4000-8000-000000000001', '西松屋1')$$,
    '22023', 'merchant_merge_invalid', '不能合并到自己'
);
select throws_ok(
    $$select public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000001', '12370000-0000-4000-8000-000000000002', '别的名字')$$,
    '22023', 'merchant_merge_name_invalid', '合并后名称只能从两边名称中选'
);

select is(
    public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000001', '12370000-0000-4000-8000-000000000002', '西松屋'),
    true, '管理员可以合并商家'
);

select is(
    (select count(*)::integer from public.transaction_record
     where merchant_id = '12370000-0000-4000-8000-000000000002' and status = 'active'),
    2, '被合并商家的记录改到目标商家'
);
select is(
    (select is_archived from public.merchant where id = '12370000-0000-4000-8000-000000000001'),
    true, '被合并商家归档'
);
select is(
    (select count(*)::integer from public.merchant_alias
     where merchant_id = '12370000-0000-4000-8000-000000000001' and not is_archived),
    0, '被合并商家的别名一并归档'
);
select is(
    (select array_agg(alias order by alias) from public.merchant_alias
     where merchant_id = '12370000-0000-4000-8000-000000000002' and not is_archived),
    array['NISHIMATSUYA', 'にしまつや', '西松屋1'],
    '被合并商家的名称与别名存为目标商家别名，只差大小写的重复别名跳过'
);
select is(
    (select count(*)::integer from public.merchant_alias
     where merchant_id = '12370000-0000-4000-8000-000000000002' and is_preferred and not is_archived),
    0, '被合并商家的显示名不会成为目标商家的显示名'
);
select is(
    (select note from public.merchant where id = '12370000-0000-4000-8000-000000000002'),
    E'常去的店\n旧备注', '被合并商家的备注接在后面'
);
select is(
    (select website_url from public.merchant where id = '12370000-0000-4000-8000-000000000002'),
    'https://www.24028.jp/', '网址沿用目标商家'
);
select is(
    public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000001', '12370000-0000-4000-8000-000000000002', '西松屋'),
    false, '已归档的商家不能再合并'
);

-- 选被合并商家的名称：目标商家原名称变为别名，与新名称相同的别名归档。
select is(
    public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000003', '12370000-0000-4000-8000-000000000004', 'Lawson'),
    true, '可以选被合并商家的名称作为合并后名称'
);
select is(
    (select name from public.merchant where id = '12370000-0000-4000-8000-000000000004'),
    'Lawson', '目标商家改用选中的名称'
);
select is(
    (select array_agg(alias order by alias) from public.merchant_alias
     where merchant_id = '12370000-0000-4000-8000-000000000004' and not is_archived),
    array['ローソン'],
    '目标商家原名称存为别名，与新名称相同的旧别名归档'
);

insert into public.merchant (id, ledger_id, name, note, sort_order, created_by, updated_by)
values
('12370000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000032',
 '长备注A', repeat('a', 600), 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12370000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000032',
 '长备注B', repeat('b', 600), 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

select throws_ok(
    $$select public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000005', '12370000-0000-4000-8000-000000000006', '长备注B')$$,
    '22023', 'merchant_merge_note_too_long', '备注合起来超过上限时拒绝'
);
select is(
    (select is_archived from public.merchant where id = '12370000-0000-4000-8000-000000000005'),
    false, '备注超长时不做任何更改'
);

select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000034","role":"authenticated"}',
    true
);
select throws_ok(
    $$select public.merge_merchants('00000000-0000-4000-8000-000000000032',
        '12370000-0000-4000-8000-000000000005', '12370000-0000-4000-8000-000000000006', '长备注B')$$,
    '42501', 'permission_denied', '普通成员不能合并商家'
);

reset role;
select function_privs_are(
    'public', 'merge_merchants', array['uuid', 'uuid', 'uuid', 'text'], 'anon', '{}'::text[],
    '未登录角色不能调用合并'
);
select function_privs_are(
    'public', 'list_merchant_record_counts', array['uuid'], 'anon', '{}'::text[],
    '未登录角色不能读取记录笔数'
);

select * from finish();
rollback;
