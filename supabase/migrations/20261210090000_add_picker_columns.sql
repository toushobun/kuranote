alter table public.app_user
add column merchant_picker_columns smallint not null default 4,
add column category_picker_columns smallint not null default 4,
add constraint app_user_merchant_picker_columns_check
check (merchant_picker_columns in (3, 4)),
add constraint app_user_category_picker_columns_check
check (category_picker_columns in (3, 4));
