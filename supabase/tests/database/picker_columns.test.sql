begin;
set local search_path = public, extensions;
select plan(19);

insert into auth.users (id, aud, role, email, raw_user_meta_data)
values
('11730000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'issue1173-1@example.test', '{"display_name":"用户一"}'),
('11730000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'issue1173-2@example.test', '{"display_name":"用户二"}');

select is((select merchant_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '商家默认四列');
select is((select category_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '分类默认四列');
select is((select account_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '账户默认四列');
select is((select frequent_merchant_count::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 8, '常用商家默认显示 8 个');
select is((select recommended_account_count::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 3, '推荐账户默认显示 3 个');

select set_config('request.jwt.claim.sub', '11730000-0000-4000-8000-000000000001', true);
set local role authenticated;
select lives_ok($$update public.app_user set merchant_picker_columns = 3, category_picker_columns = 3, account_picker_columns = 3 where id = auth.uid()$$, '可以修改自己的偏好');
select is((select merchant_picker_columns::integer from public.app_user where id = auth.uid()), 3, '商家偏好已保存');
select is((select category_picker_columns::integer from public.app_user where id = auth.uid()), 3, '分类偏好已保存');
select is((select account_picker_columns::integer from public.app_user where id = auth.uid()), 3, '账户偏好已保存');
select lives_ok($$update public.app_user set merchant_picker_columns = 6, frequent_merchant_count = 24, recommended_account_count = 3 where id = auth.uid()$$, '每行最多 6 个、常用最多 24 个');
select is((select frequent_merchant_count::integer from public.app_user where id = auth.uid()), 24, '常用商家显示数量已保存');
select throws_ok($$update public.app_user set merchant_picker_columns = 7 where id = auth.uid()$$, '23514', null, '拒绝非法商家列数');
select throws_ok($$update public.app_user set category_picker_columns = 2 where id = auth.uid()$$, '23514', null, '拒绝非法分类列数');
select throws_ok($$update public.app_user set account_picker_columns = 2 where id = auth.uid()$$, '23514', null, '拒绝非法账户列数');
select throws_ok($$update public.app_user set frequent_merchant_count = 25 where id = auth.uid()$$, '23514', null, '拒绝超过 24 的常用商家数量');
select throws_ok($$update public.app_user set frequent_merchant_count = 2 where id = auth.uid()$$, '23514', null, '拒绝少于 3 的常用商家数量');
select throws_ok($$update public.app_user set recommended_account_count = 25 where id = auth.uid()$$, '23514', null, '拒绝超过 24 的推荐账户数量');
select throws_ok($$update public.app_user set recommended_account_count = 2 where id = auth.uid()$$, '23514', null, '拒绝少于 3 的推荐账户数量');
update public.app_user set merchant_picker_columns = 3 where id = '11730000-0000-4000-8000-000000000002';
reset role;
select is((select merchant_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000002'), 4, '不能修改其他用户的偏好');

select * from finish();
rollback;
