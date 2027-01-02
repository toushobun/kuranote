-- 标明经 API 令牌（用户的 AI）记下 / 最后修改的记录：编辑页「记录 / 修改」的名字后加「AI」小标。
-- 令牌签发的 JWT 带 api_token_id（#1402）；写入时由触发器按 JWT 自动标记，客户端传什么都不算。
-- AI 代记的记录和导入的记录一样，不算「亲手记的」，不参与记账习惯与「再记一笔」。
begin;

alter table public.transaction_record
    add column created_via_api_token boolean not null default false,
    add column updated_via_api_token boolean not null default false;

comment on column public.transaction_record.created_via_api_token is
    '经 API 令牌新增的记录（用户的 AI 代记）。';
comment on column public.transaction_record.updated_via_api_token is
    '最后一次由用户发起的修改经 API 令牌完成（新增也算一次）。';

create function public.mark_transaction_record_api_token()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
    v_via_token boolean := nullif(auth.jwt() ->> 'api_token_id', '') is not null;
begin
    if tg_op = 'INSERT' then
        new.created_via_api_token := v_via_token;
        new.updated_via_api_token := v_via_token;
        return new;
    end if;

    new.created_via_api_token := old.created_via_api_token;
    if v_via_token then
        new.updated_via_api_token := true;
    elsif auth.uid() is not null and new.updated_by is not distinct from auth.uid() then
        new.updated_via_api_token := false;
    else
        -- 系统任务或不改修改人的派生更新：保持原样。
        new.updated_via_api_token := old.updated_via_api_token;
    end if;
    return new;
end;
$$;

create trigger transaction_record_mark_api_token
before insert or update on public.transaction_record
for each row
execute function public.mark_transaction_record_api_token();

-- 补标以前经令牌写入的记录：令牌 2026-12-24 才上线，操作记录保留 90 天，全部都在。
-- 不触发记录上的其他触发器（不改 updated_at、不产生操作记录）。
alter table public.transaction_record disable trigger user;

update public.transaction_record r
set created_via_api_token = true
where exists (
    select 1
    from public.ledger_activity a
    join public.ledger_activity_target t on t.activity_id = a.id
    where a.api_token_id is not null
      and a.undo_of is null
      and t.target_type = 'transaction_record'
      and t.target_id = r.id
      and t.change = 'create'
);

update public.transaction_record r
set updated_via_api_token = true
from (
    select distinct on (t.target_id) t.target_id, a.api_token_id
    from public.ledger_activity a
    join public.ledger_activity_target t on t.activity_id = a.id
    where t.target_type = 'transaction_record'
    order by t.target_id, a.created_at desc, a.id desc
) latest
where latest.target_id = r.id
  and latest.api_token_id is not null;

alter table public.transaction_record enable trigger user;

-- 记账习惯：导入的与 AI 代记的都不算（返回 null）。
create or replace function public.entry_habit_tier(p_record_id uuid, p_created_by uuid)
returns integer
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
    select case
        when exists (
            select 1 from public.transaction_record_import_source s
            where s.transaction_record_id = p_record_id
        ) then null
        when exists (
            select 1 from public.transaction_record r
            where r.id = p_record_id and r.created_via_api_token
        ) then null
        when p_created_by is not distinct from (select auth.uid()) then 1
        else 2
    end;
$$;

commit;
