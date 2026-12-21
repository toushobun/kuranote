-- #1250：把已有商家合并到还没添加到账本的预设商家（同一事务：先添加预设，再合并）。
begin;

set local search_path = public, extensions;
select plan(11);

insert into public.merchant (id, ledger_id, name, note, sort_order, created_by, updated_by)
values
('12500000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000032',
 '西松屋1', '旧备注', 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('12500000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000032',
 '长备注', repeat('a', 600), 0,
 '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');

create function pg_temp.payload(preset_name text, note_alias text default 'Nishimatsuya')
returns jsonb language sql as $$
  select jsonb_build_object(
    'accounts', '[]'::jsonb, 'multiAccountPaymentEnabled', false, 'specialStatusEnabled', false,
    'merchantTags', jsonb_build_array(jsonb_build_object('key', 'shopping1250', 'name', '购物1250', 'icon', 'supermarket')),
    'merchants', jsonb_build_array(jsonb_build_object(
      'matchNames', jsonb_build_array(preset_name, note_alias), 'name', preset_name,
      'websiteUrl', 'https://www.24028.jp/',
      'iconUrl', 'https://project.supabase.co/storage/v1/object/public/website-icons/www.24028.jp',
      'aliases', jsonb_build_array(jsonb_build_object('alias', note_alias, 'locale', 'en')),
      'tagKeys', jsonb_build_array('shopping1250')
    ))
  );
$$;

select ok(
    not has_function_privilege('anon', 'public.merge_merchant_into_preset(uuid,uuid,jsonb,text)', 'execute'),
    '匿名角色无 RPC 执行权限'
);

set local role authenticated;
select set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',
    true
);

create temp table preset_record_ids (id uuid not null);
insert into preset_record_ids
select public.create_transaction(
    '00000000-0000-4000-8000-000000000032', 'expense', '2099-07-01 00:00:00+00',
    jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '00000000-0000-4000-8000-000000005021')),
    jsonb_build_array(jsonb_build_object('accountId', '00000000-0000-4000-8000-000000000043')),
    '12500000-0000-4000-8000-000000000001', '#1250 被合并'
);

select throws_ok(
    $$select public.merge_merchant_into_preset('00000000-0000-4000-8000-000000000032',
        '12500000-0000-4000-8000-000000000001',
        jsonb_set(pg_temp.payload('西松屋1250'), '{merchants}', '[]'::jsonb), '西松屋1250')$$,
    '22023', 'merchant_preset_invalid', '一次只能合并到一家预设商家'
);

select throws_ok(
    $$select public.merge_merchant_into_preset('00000000-0000-4000-8000-000000000032',
        '12500000-0000-4000-8000-000000000002', pg_temp.payload('长备注预设'), '别的名字')$$,
    '22023', 'merchant_merge_name_invalid', '合并失败时报错'
);
select is(
    (select count(*)::integer from public.merchant
     where ledger_id = '00000000-0000-4000-8000-000000000032' and name = '长备注预设'),
    0, '合并失败时不留下刚添加的预设商家'
);

select is(
    public.merge_merchant_into_preset('00000000-0000-4000-8000-000000000032',
        '12500000-0000-4000-8000-000000000001', pg_temp.payload('西松屋1250'), '西松屋1250'),
    true, '可以按预设添加并合并'
);

select is(
    (select count(*)::integer from public.transaction_record tr
     join public.merchant m on m.id = tr.merchant_id
     where tr.id in (select id from preset_record_ids)
       and m.name = '西松屋1250' and not m.is_archived),
    1, '被合并商家的记录改到新添加的预设商家'
);
select is(
    (select is_archived from public.merchant where id = '12500000-0000-4000-8000-000000000001'),
    true, '被合并商家归档'
);
select is(
    (select array_agg(a.alias order by a.alias) from public.merchant_alias a
     join public.merchant m on m.id = a.merchant_id
     where m.name = '西松屋1250' and not m.is_archived and not a.is_archived),
    array['Nishimatsuya', '西松屋1'],
    '预设别名保留，被合并商家名称存为别名'
);
select is(
    (select m.website_url || '|' || m.note from public.merchant m
     where m.name = '西松屋1250' and not m.is_archived),
    'https://www.24028.jp/|旧备注',
    '网址按预设，被合并商家的备注接过来'
);
select is(
    (select count(*)::integer from public.merchant_tag_links l
     join public.merchant m on m.id = l.merchant_id
     join public.merchant_tags t on t.id = l.tag_id
     where m.name = '西松屋1250' and not m.is_archived and t.name = '购物1250'),
    1, '按预设带上商家分类'
);

select is(
    public.merge_merchant_into_preset('00000000-0000-4000-8000-000000000032',
        '12500000-0000-4000-8000-000000000002', pg_temp.payload('西松屋1250'), '西松屋1250'),
    false, '预设商家已在账本里时不重复添加，返回 false'
);

select * from finish();
rollback;
