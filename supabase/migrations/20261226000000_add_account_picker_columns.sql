alter table public.app_user
add column account_picker_columns smallint not null default 4,
add constraint app_user_account_picker_columns_check
check (account_picker_columns in (3, 4));
