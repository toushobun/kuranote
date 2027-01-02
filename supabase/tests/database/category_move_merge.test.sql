-- #1257：小分类移到其他大分类、合并两个小分类。
begin;

set local search_path = public, extensions;
select plan(19);

insert into public.category (id, ledger_id, parent_id, type, name, icon_name, sort_order, created_by, updated_by)
values
('12570000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032', null,
 'expense', '测试餐饮', 'dining', 900,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032', null,
 'expense', '测试零食', 'snack', 910,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000032',
 '12570000-0000-4000-8000-000000000001', 'expense', '咖啡', 'coffee', 10,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000032',
 '12570000-0000-4000-8000-000000000001', 'expense', '午餐', 'bento', 20,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000032',
 '12570000-0000-4000-8000-000000000001', 'expense', '外食', 'noodles', 30,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000032',
 '12570000-0000-4000-8000-000000000002', 'expense', '饮料', 'juice', 10,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12570000-0000-4000-8000-000000000022', '00000000-0000-4000-8000-000000000032',
 '12570000-0000-4000-8000-000000000002', 'expense', '午餐', 'bento', 20,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

-- 移动小分类
select is(
    public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000011', '12570000-0000-4000-8000-000000000002',
        array['12570000-0000-4000-8000-000000000021', '12570000-0000-4000-8000-000000000011',
              '12570000-0000-4000-8000-000000000022']::uuid[]),
    3, '可以把小分类移到其他大分类并保存目标排序'
);
select is(
    (select parent_id from public.category where id = '12570000-0000-4000-8000-000000000011'),
    '12570000-0000-4000-8000-000000000002'::uuid, '小分类的大分类已改变'
);
select is(
    (select array_agg(id order by sort_order) from public.category
     where parent_id = '12570000-0000-4000-8000-000000000002' and not is_archived),
    array['12570000-0000-4000-8000-000000000021', '12570000-0000-4000-8000-000000000011',
          '12570000-0000-4000-8000-000000000022']::uuid[],
    '目标大分类按提交顺序排序'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000012', '12570000-0000-4000-8000-000000000002',
        array['12570000-0000-4000-8000-000000000021', '12570000-0000-4000-8000-000000000011',
              '12570000-0000-4000-8000-000000000022', '12570000-0000-4000-8000-000000000012']::uuid[])$$,
    '23505', 'category_name_conflict', '目标大分类已有同名小分类时不能移动'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '12570000-0000-4000-8000-000000000001',
        array['12570000-0000-4000-8000-000000000012', '12570000-0000-4000-8000-000000000013']::uuid[])$$,
    '22023', 'category_parent_invalid', '不能移到原来的大分类'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000005001',
        array['12570000-0000-4000-8000-000000000013']::uuid[])$$,
    '22023', 'category_parent_invalid', '不能移到不同类型的大分类'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', (select id from public.category
          where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'system_expense'),
        array['12570000-0000-4000-8000-000000000013']::uuid[])$$,
    '22023', 'category_system_parent_locked', '不能移进系统大分类'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '12570000-0000-4000-8000-000000000002',
        array['12570000-0000-4000-8000-000000000013']::uuid[])$$,
    '22023', 'category_set_invalid', '提交的排序必须包含目标大分类下全部小分类'
);
select throws_ok(
    $$select public.move_category_to_parent('00000000-0000-4000-8000-000000000032',
        (select id from public.category
          where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund'),
        '00000000-0000-4000-8000-000000005001',
        array[(select id from public.category
          where ledger_id = '00000000-0000-4000-8000-000000000032' and system_key = 'refund')]::uuid[])$$,
    '22023', 'category_system_locked', '系统小分类不能移动'
);

-- 合并小分类
create temp table merge_record_ids (id uuid not null, label text not null);
insert into merge_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-01 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '12570000-0000-4000-8000-000000000013')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '00000000-0000-4000-8000-000000001001', '#1257 被合并'
), 'active';
insert into merge_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-02 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 200, 'categoryId', '12570000-0000-4000-8000-000000000013')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '00000000-0000-4000-8000-000000001001', '#1257 已删除'
), 'deleted';
insert into merge_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-06-03 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 300, 'categoryId', '12570000-0000-4000-8000-000000000012')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '00000000-0000-4000-8000-000000001001', '#1257 保留方'
), 'keep';

reset role;
update public.transaction_record set status = 'deleted', deleted_at = now()
where id = (select id from merge_record_ids where label = 'deleted');
set local role authenticated;

select is(
    (select record_count from public.list_category_record_counts('00000000-0000-4000-8000-000000000032')
     where category_id = '12570000-0000-4000-8000-000000000013'),
    1, '笔数只算有效记录'
);
select throws_ok(
    $$select public.merge_categories('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '12570000-0000-4000-8000-000000000013')$$,
    '22023', 'category_merge_invalid', '不能和自己合并'
);
select throws_ok(
    $$select public.merge_categories('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000005002')$$,
    '22023', 'category_merge_invalid', '不能合并不同类型的小分类'
);
select is(
    public.merge_categories('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000013', '12570000-0000-4000-8000-000000000001'),
    false, '大分类不能参与合并'
);
select is(
    public.merge_categories('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000012', '12570000-0000-4000-8000-000000000013'),
    true, '管理员可以合并小分类'
);
select is(
    (select category_id from public.transaction_item ti
     where ti.transaction_record_id = (select id from merge_record_ids where label = 'active')),
    '12570000-0000-4000-8000-000000000012'::uuid, '有效记录改到保留方'
);
reset role;
select is(
    (select category_id from public.transaction_item ti
     where ti.transaction_record_id = (select id from merge_record_ids where label = 'deleted')),
    '12570000-0000-4000-8000-000000000013'::uuid, '已删除记录保留原分类'
);
set local role authenticated;
select is(
    (select is_archived from public.category where id = '12570000-0000-4000-8000-000000000013'),
    true, '被合并方归档'
);

-- 报销关联明细（seed 9156，分类 5040）也一起改分类。
select is(
    public.merge_categories('00000000-0000-4000-8000-000000000032',
        '12570000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000005040'),
    true, '含报销关联明细的小分类也能合并'
);
select is(
    (select category_id from public.transaction_item
     where id = '00000000-0000-4000-8000-000000009156'),
    '12570000-0000-4000-8000-000000000012'::uuid, '报销关联明细改到保留方'
);

select * from finish();
rollback;
