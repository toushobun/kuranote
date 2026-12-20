-- 后台导入（#1242）失败处理：区分「可以直接重试」（网络、数据库等临时问题，已自动重试）
-- 与「需要先修改」（数据本身的问题）。
begin;

alter table public.import_job_unit
    add column retryable boolean not null default false;

commit;
