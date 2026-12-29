-- 选择抽屉每行显示数量放宽到 3～6；新增顶部「常用商家」「推荐账户」显示数量（3～24，默认 8 / 3）。
alter table public.app_user
drop constraint app_user_merchant_picker_columns_check,
drop constraint app_user_category_picker_columns_check,
drop constraint app_user_account_picker_columns_check,
add constraint app_user_merchant_picker_columns_check
check (merchant_picker_columns between 3 and 6),
add constraint app_user_category_picker_columns_check
check (category_picker_columns between 3 and 6),
add constraint app_user_account_picker_columns_check
check (account_picker_columns between 3 and 6),
add column frequent_merchant_count smallint not null default 8,
add column recommended_account_count smallint not null default 3,
add constraint app_user_frequent_merchant_count_check
check (frequent_merchant_count between 3 and 24),
add constraint app_user_recommended_account_count_check
check (recommended_account_count between 3 and 24);
