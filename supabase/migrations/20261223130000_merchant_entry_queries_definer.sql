-- #1356：常用商家与商家历史查询以登录用户身份执行时，每笔记录调用 entry_habit_tier 都要对
-- transaction_record_import_source 逐行跑 RLS（current_user_is_active_ledger_member），
-- 1700 笔记录约 0.5 秒。两个函数开头已校验当前用户是账本成员，所有查询都限定 p_ledger_id，
-- 改为 security definer 绕开逐行 RLS；结果与权限（anon 不可调用、非成员返回空）不变。
begin;

alter function public.load_frequent_transaction_merchants(uuid, integer)
    security definer
    set search_path = pg_catalog, pg_temp;
alter function public.load_merchant_entry_history(uuid, uuid, integer)
    security definer
    set search_path = pg_catalog, pg_temp;

commit;
