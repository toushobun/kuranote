begin;
set local search_path = public, extensions;
select plan(11);

insert into auth.users (id, aud, role, email, raw_user_meta_data)
values
('11730000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'issue1173-1@example.test', '{"display_name":"用户一"}'),
('11730000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'issue1173-2@example.test', '{"display_name":"用户二"}');

select is((select merchant_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '商家默认四列');
select is((select category_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '分类默认四列');
select is((select account_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000001'), 4, '账户默认四列');

select set_config('request.jwt.claim.sub', '11730000-0000-4000-8000-000000000001', true);
set local role authenticated;
select lives_ok($$update public.app_user set merchant_picker_columns = 3, category_picker_columns = 3, account_picker_columns = 3 where id = auth.uid()$$, '可以修改自己的偏好');
select is((select merchant_picker_columns::integer from public.app_user where id = auth.uid()), 3, '商家偏好已保存');
select is((select category_picker_columns::integer from public.app_user where id = auth.uid()), 3, '分类偏好已保存');
select is((select account_picker_columns::integer from public.app_user where id = auth.uid()), 3, '账户偏好已保存');
select throws_ok($$update public.app_user set merchant_picker_columns = 5 where id = auth.uid()$$, '23514', null, '拒绝非法商家列数');
select throws_ok($$update public.app_user set category_picker_columns = 2 where id = auth.uid()$$, '23514', null, '拒绝非法分类列数');
select throws_ok($$update public.app_user set account_picker_columns = 2 where id = auth.uid()$$, '23514', null, '拒绝非法账户列数');
update public.app_user set merchant_picker_columns = 3 where id = '11730000-0000-4000-8000-000000000002';
reset role;
select is((select merchant_picker_columns::integer from public.app_user where id = '11730000-0000-4000-8000-000000000002'), 4, '不能修改其他用户的偏好');

select * from finish();
rollback;
