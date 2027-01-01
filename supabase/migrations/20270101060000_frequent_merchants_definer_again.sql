-- 常用商家查询重新改为 security definer：#1356 曾改过（20261223130000），
-- 20261229040000 用 create or replace 重写函数体时没写 security definer，又变回逐行跑 RLS，
-- 生产记账页这一查询平均约 1 秒。函数开头仍校验当前用户是账本成员、只查 p_ledger_id，结果与权限不变。
begin;

alter function public.load_frequent_transaction_merchants(uuid, integer)
    security definer
    set search_path = pg_catalog, pg_temp;

commit;
