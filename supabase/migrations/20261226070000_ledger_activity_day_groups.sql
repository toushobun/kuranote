-- 操作记录按天 / 按月分组折叠（#1455）。
-- ① 按天统计条数（日期按传入时区算），页面据此画出「7 天内」与按月的分组。
-- ② 读取记录加 p_day，展开某一天时只读那一天（同一天内仍用 before 游标翻页）。

create function public.load_ledger_activity_day_counts(
    p_ledger_id uuid,
    p_actor_user_id uuid default null,
    p_target_type text default null,
    p_time_zone text default 'Asia/Tokyo'
) returns jsonb
    language plpgsql stable security definer
    set search_path = pg_catalog, pg_temp
as $$
declare
    v_result jsonb;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_is_active_ledger_member(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;
    if p_time_zone is null or not exists (select 1 from pg_timezone_names where name = p_time_zone) then
        raise exception 'invalid_time_zone' using errcode = '22023';
    end if;

    select coalesce(jsonb_agg(jsonb_build_object('day', day, 'count', n) order by day desc), '[]'::jsonb)
    into v_result
    from (
        select (a.created_at at time zone p_time_zone)::date as day, count(*) as n
        from public.ledger_activity a
        where a.ledger_id = p_ledger_id
          and (p_actor_user_id is null or a.actor_user_id = p_actor_user_id)
          and (
              p_target_type is null
              or exists (
                  select 1 from public.ledger_activity_target t
                  where t.activity_id = a.id
                    and public.ledger_activity_filter_group(t.target_type) = p_target_type
              )
          )
        group by 1
    ) days;

    return v_result;
end;
$$;

revoke all on function public.load_ledger_activity_day_counts(uuid, uuid, text, text) from public, anon;
grant execute on function public.load_ledger_activity_day_counts(uuid, uuid, text, text) to authenticated;

drop function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid, text);

-- 商家分类排在它影响到的商家前面（超过 50 个对象时也一定返回）。
create function public.load_ledger_activities(p_ledger_id uuid, p_limit integer default 20, p_before_created_at timestamptz default null, p_before_id uuid default null, p_actor_user_id uuid default null, p_target_type text default null, p_day date default null, p_time_zone text default 'Asia/Tokyo') returns jsonb
    language plpgsql stable security definer
    set search_path = pg_catalog, pg_temp
as $$
declare
    v_result jsonb;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated' using errcode = '28000';
    end if;
    if not public.current_user_is_active_ledger_member(p_ledger_id) then
        raise exception 'ledger_forbidden' using errcode = '42501';
    end if;
    if p_day is not null and (p_time_zone is null or not exists (select 1 from pg_timezone_names where name = p_time_zone)) then
        raise exception 'invalid_time_zone' using errcode = '22023';
    end if;

    select coalesce(jsonb_agg(row_data order by created_at desc, id desc), '[]'::jsonb)
    into v_result
    from (
        select
            a.id,
            a.created_at,
            jsonb_build_object(
                'id', a.id,
                'actorUserId', a.actor_user_id,
                'createdAt', a.created_at,
                'undoOf', a.undo_of,
                'undoneAt', a.undone_at,
                'undoneBy', a.undone_by,
                'targetCount', target_count.n,
                'targets', (
                    select coalesce(jsonb_agg(jsonb_build_object(
                        'targetType', t.target_type,
                        'targetId', t.target_id,
                        'change', t.change,
                        'summary', t.summary,
                        'undoStatus', public.ledger_activity_target_undo_status(a, t),
                        -- 改前 / 改后只给单个对象的操作，以及合并里的商家 / 分类（详情里显示对比）。
                        'before', case
                            when target_count.n = 1 or t.target_type <> 'transaction_record' then t.before
                        end,
                        'after', case
                            when target_count.n = 1 or t.target_type <> 'transaction_record' then t.after
                        end
                    ) order by t.target_type = 'transaction_record', t.target_type <> 'merchant_tag', t.target_id), '[]'::jsonb)
                    from (
                        select t2.*
                        from public.ledger_activity_target t2
                        where t2.activity_id = a.id
                        order by t2.target_type = 'transaction_record', t2.target_type <> 'merchant_tag', t2.target_id
                        limit 50
                    ) t
                )
            ) as row_data
        from public.ledger_activity a
        cross join lateral (
            select count(*) as n from public.ledger_activity_target t3 where t3.activity_id = a.id
        ) target_count
        where a.ledger_id = p_ledger_id
          and (p_actor_user_id is null or a.actor_user_id = p_actor_user_id)
          and (
              p_target_type is null
              or exists (
                  select 1 from public.ledger_activity_target t4
                  where t4.activity_id = a.id
                    and public.ledger_activity_filter_group(t4.target_type) = p_target_type
              )
          )
          and (
              p_day is null
              or (
                  a.created_at >= (p_day::timestamp at time zone p_time_zone)
                  and a.created_at < ((p_day + 1)::timestamp at time zone p_time_zone)
              )
          )
          and (
              p_before_created_at is null
              or (a.created_at, a.id) < (p_before_created_at, p_before_id)
          )
        order by a.created_at desc, a.id desc
        limit least(greatest(coalesce(p_limit, 20), 1), 100)
    ) page;

    return v_result;
end;
$$;

revoke all on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid, text, date, text) from public, anon;
grant execute on function public.load_ledger_activities(uuid, integer, timestamptz, uuid, uuid, text, date, text) to authenticated;
