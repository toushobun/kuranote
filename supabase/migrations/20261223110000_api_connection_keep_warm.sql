-- #1348：数据库 API 连接保温。PostgREST 连接空闲约 30 秒就被关闭，隔一段时间重开 App 时
-- 第一批请求每个要多等 0.4〜0.6 秒新开连接。每 20 秒并发调用几次空 RPC，让连接常驻。
-- API 地址与 publishable key 只放在生产 Vault；本地与 CI 没有时任务什么都不做。
-- 停止：select cron.unschedule('keep-api-connections-warm');
begin;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- 保温请求的目标：什么都不做，只让 API 占用一次数据库连接（响应 204，无内容）。
create function public.keep_api_connection_warm()
returns void
language plpgsql
stable
set search_path = pg_catalog, pg_temp
as $$
begin
end;
$$;

revoke all on function public.keep_api_connection_warm() from public;
grant execute on function public.keep_api_connection_warm() to anon, authenticated;

-- 由 pg_cron 调用：并发发出保温请求（pg_net 异步批量发送）。只给 cron 的执行者用，不经 API 暴露。
create function public.warm_api_connections()
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_url text;
    v_key text;
begin
    select s.decrypted_secret into v_url
    from vault.decrypted_secrets s
    where s.name = 'keep_warm_api_url';
    select s.decrypted_secret into v_key
    from vault.decrypted_secrets s
    where s.name = 'keep_warm_api_key';

    if v_url is null or v_key is null then
        return;
    end if;

    -- 6 条并发：一次页面读取通常同时发出多条查询，只保温 1 条连接不够。
    for i in 1..6 loop
        perform net.http_post(
            url := v_url || '/rest/v1/rpc/keep_api_connection_warm',
            headers := jsonb_build_object('apikey', v_key, 'Content-Type', 'application/json'),
            body := '{}'::jsonb,
            timeout_milliseconds := 5000
        );
    end loop;
end;
$$;

revoke all on function public.warm_api_connections() from public, anon, authenticated, service_role;

-- 连接空闲约 30 秒被关闭，20 秒一次即可常驻。
select cron.schedule(
    'keep-api-connections-warm',
    '20 seconds',
    'select public.warm_api_connections()'
);

-- cron 运行记录不会自动删除，每天清掉一天前的记录，避免越积越多。
select cron.schedule(
    'prune-cron-job-run-details',
    '30 18 * * *',
    $$delete from cron.job_run_details where end_time < now() - interval '1 day'$$
);

commit;
