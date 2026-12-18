begin;
set local search_path = public, extensions;
select plan(34);

insert into public.ledger (id, name, base_currency, owner_user_id, created_by, updated_by)
values ('87800000-0000-4000-8000-000000000001', '预设添加测试', 'JPY', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');
insert into public.ledger_member (ledger_id, user_id, role, status, joined_at, created_by, updated_by)
values
('87800000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000031', 'owner', 'active', now(), '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'),
('87800000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000034', 'member', 'active', now(), '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');
insert into public.merchant (id, ledger_id, name, created_by, updated_by)
values ('87810000-0000-4000-8000-000000000001', '87800000-0000-4000-8000-000000000001', 'Existing', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');
insert into public.merchant_alias (merchant_id, alias, is_preferred, created_by, updated_by)
values ('87810000-0000-4000-8000-000000000001', 'Known_alias', true, '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');
insert into public.merchant_tags (id, ledger_id, name, icon, created_by)
values ('87820000-0000-4000-8000-000000000001', '87800000-0000-4000-8000-000000000001', 'tAg', 'favorite', '00000000-0000-4000-8000-000000000031');

create function pg_temp.payload(names text[], tag_name text default 'Tag') returns jsonb language sql as $$
  select jsonb_build_object(
    'accounts', '[]'::jsonb, 'multiAccountPaymentEnabled', false, 'specialStatusEnabled', false,
    'merchantTags', jsonb_build_array(jsonb_build_object('key', 'tag', 'name', tag_name, 'icon', 'supermarket')),
    'merchants', coalesce((select jsonb_agg(jsonb_build_object(
      'matchNames', jsonb_build_array(n, n || '_alias'), 'name', n, 'websiteUrl', 'https://example.com/',
      'iconUrl', 'https://project.supabase.co/storage/v1/object/public/website-icons/example.com',
      'aliases', jsonb_build_array(jsonb_build_object('alias', n || '_alias', 'locale', 'en')),
      'tagKeys', jsonb_build_array('tag')
    )) from unnest(names) n), '[]'::jsonb)
  );
$$;
create function pg_temp.add(names text[], tag_name text default 'Tag') returns integer language sql as $$
  select public.add_merchant_presets('87800000-0000-4000-8000-000000000001', pg_temp.payload(names, tag_name));
$$;

select ok(not has_function_privilege('anon', 'public.add_merchant_presets(uuid,jsonb)', 'execute'), '匿名角色无 RPC 执行权限');
select set_config('request.jwt.claim.sub', '', true);
select throws_ok($$select pg_temp.add(array['New'])$$, '42501', 'auth_required', '拒绝没有登录身份的调用');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000034', true);
set local role authenticated;
select throws_ok($$select pg_temp.add(array['New'])$$, '42501', 'permission_denied', '普通成员无管理商家权限');
reset role;
select set_config('request.jwt.claim.sub', '', true);
insert into public.ledger_member(ledger_id, user_id, role, status, joined_at, removed_at, created_by, updated_by)
values('87800000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000034', 'admin', 'removed', now(), now(), '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000034', true);
set local role authenticated;
select throws_ok($$select pg_temp.add(array['New'])$$, '42501', 'permission_denied', '已移除的管理员身份不能授予管理权限');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000031', true);
select ok(not has_function_privilege('service_role', 'public.add_merchant_presets(uuid,jsonb)', 'execute'), '服务角色无 RPC 执行权限');
select ok(has_function_privilege('authenticated', 'public.add_merchant_presets(uuid,jsonb)', 'execute'), '登录角色具有 RPC 执行权限');
select is(pg_temp.add(array['eXISTING']), 0, '正式名称忽略大小写命中时跳过');
select is(pg_temp.add(array['Known']), 0, '预设别名与已有展示别名匹配时跳过');
select is(pg_temp.add(array['KNOWN_ALIAS']), 0, '预设正式名称与已有别名忽略大小写匹配时跳过');
select is((select count(*) from public.merchant_alias where merchant_id = '87810000-0000-4000-8000-000000000001'), 1::bigint, '已存在商家不补别名');
select is((select website_url from public.merchant where id = '87810000-0000-4000-8000-000000000001'), null::text, '已存在商家不补官网');
select is((select count(*) from public.merchant_tag_links where merchant_id = '87810000-0000-4000-8000-000000000001'), 0::bigint, '已存在商家不补标签');
select is(pg_temp.add(array['New']), 1, '原子写入新商家');
select is((select count(*) from public.merchant_tags where ledger_id = '87800000-0000-4000-8000-000000000001'), 1::bigint, '忽略大小写沿用未归档标签');
select is((select icon from public.merchant_tags where id = '87820000-0000-4000-8000-000000000001'), 'favorite', '沿用标签不修改已有图标');
select is((select count(*) from public.merchant_tag_links l join public.merchant m on m.id = l.merchant_id where m.name = 'New' and m.ledger_id = '87800000-0000-4000-8000-000000000001'), 1::bigint, '写入商家标签关联');
select is((select website_url from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'New'), 'https://example.com/', '写入模板官网');
select is((select icon_url from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'New'), 'https://project.supabase.co/storage/v1/object/public/website-icons/example.com', '头像为该官网在 Storage 中的地址');
select is((select a.locale from public.merchant_alias a join public.merchant m on m.id = a.merchant_id where m.ledger_id = '87800000-0000-4000-8000-000000000001' and m.name = 'New'), 'en', '写入模板别名与语言');
select is(pg_temp.add(array['NEW']), 0, '重复提交在事务内再次判重');
select is(pg_temp.add(array['Another'], 'Other'), 1, '缺少标签时与商家一并创建');
select is((select icon from public.merchant_tags where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'Other'), 'supermarket', '新标签使用模板图标');

reset role;
update public.merchant_tags set is_archived = true, archived_at = now(), archived_by = '00000000-0000-4000-8000-000000000031' where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'Other';
set local role authenticated;
select is(pg_temp.add(array['Third'], 'OTHER'), 1, '已归档同名标签视为不存在');
select is((select count(*) from public.merchant_tags where ledger_id = '87800000-0000-4000-8000-000000000001' and lower(name) = 'other' and is_archived = false), 1::bigint, '归档标签不恢复，只创建新的有效标签');

-- 归档商家和移除别名均等同删除，不阻止预设重新添加。
reset role;
update public.merchant set is_archived = true, archived_at = now(), archived_by = '00000000-0000-4000-8000-000000000031'
where id = '87810000-0000-4000-8000-000000000001';
set local role authenticated;
select is(pg_temp.add(array['eXISTING']), 1, '已归档同名商家允许从预设重新添加');
select is((select count(*) from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and lower(name) = 'existing'), 2::bigint, '保留归档记录并创建新商家，不恢复原记录');
select is((select count(*) from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and lower(name) = 'existing' and is_archived = false), 1::bigint, '重新添加只有一个有效同名商家');
select is(pg_temp.add(array['KNOWN_ALIAS']), 1, '归档商家的有效残留别名不参与判重');

reset role;
update public.merchant_alias set is_archived = true, is_preferred = false, archived_at = now(), archived_by = '00000000-0000-4000-8000-000000000031'
where alias = 'New_alias' and merchant_id in (select id from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001');
insert into public.merchant_alias(merchant_id, alias, is_archived, archived_at, archived_by, created_by, updated_by)
select id, 'Removed_alias', true, now(), '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000031'
from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'New';
set local role authenticated;
select is(pg_temp.add(array['NEW_ALIAS']), 1, '预设正式名匹配已移除别名时仍可添加');
select is(pg_temp.add(array['Removed']), 1, '预设别名匹配已移除别名时仍可添加');
select is((select count(*) from public.merchant_alias a join public.merchant m on m.id = a.merchant_id where m.ledger_id = '87800000-0000-4000-8000-000000000001' and m.name = 'New' and a.is_archived = true), 2::bigint, '移除的别名保持归档，不补充或恢复原商家资料');

reset role;
create function pg_temp.reject_alias() returns trigger language plpgsql as $$ begin if new.alias = 'Fail_alias' then raise exception 'test_atomic_failure'; end if; return new; end; $$;
create trigger test_preset_atomic_failure before insert on public.merchant_alias for each row execute function pg_temp.reject_alias();
set local role authenticated;
select throws_ok($$select pg_temp.add(array['AtomicFirst','Fail'], 'AtomicTag')$$, 'P0001', 'test_atomic_failure', '第二个商家别名写入失败时整个批次失败');
select is((select count(*) from public.merchant where ledger_id = '87800000-0000-4000-8000-000000000001' and name in ('AtomicFirst','Fail')), 0::bigint, '失败回滚批次全部商家');
select is((select count(*) from public.merchant_tags where ledger_id = '87800000-0000-4000-8000-000000000001' and name = 'AtomicTag'), 0::bigint, '失败回滚新标签及关联');

select * from finish();
rollback;
