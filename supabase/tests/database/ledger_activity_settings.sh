#!/usr/bin/env bash
# #1324 第三步：账本设置、成员、邀请（只记录）与导入摘要（每一步分开提交）。
set -euo pipefail

project_id="$(sed -n 's/^[[:space:]]*project_id[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' supabase/config.toml | head -n 1)"
if [[ -z "${project_id}" ]]; then
  echo "无法从 supabase/config.toml 读取 project_id。" >&2
  exit 1
fi
readonly db_container="supabase_db_${project_id}"
if [[ "$(docker inspect -f '{{.State.Running}}' "${db_container}" 2>/dev/null || true)" != "true" ]]; then
  echo "找不到当前项目的本地 Supabase 数据库容器：${db_container}。" >&2
  exit 1
fi

psql_in_db() {
  docker exec -i "${db_container}" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres "$@"
}

readonly ledger_id="00000000-0000-4000-8000-000000000032"
readonly owner_id="00000000-0000-4000-8000-000000000031"
readonly member_id="00000000-0000-4000-8000-000000000034"
readonly account_id="00000000-0000-4000-8000-000000000041"
readonly marker="#1324设置"

as_user() {
  echo "set local role authenticated;
select set_config('request.jwt.claims', '{\"sub\":\"$1\",\"role\":\"authenticated\"}', true);"
}

# 以指定用户在单独的事务里执行并提交，输出最后一个查询结果。
run_as() {
  local user="$1"
  shift
  psql_in_db -A -t -q <<SQL | tr -d '\r' | sed '/^$/d' | tail -n 1
begin;
$(as_user "${user}")
$*
commit;
SQL
}

query() {
  psql_in_db -A -t -q -c "$1" | tr -d '\r' | sed '/^$/d' | tail -n 1
}

ledger_name="$(query "select name from public.ledger where id = '${ledger_id}'")"
member_row="$(query "select id from public.ledger_member where ledger_id = '${ledger_id}' and user_id = '${member_id}'")"
member_role="$(query "select role from public.ledger_member where id = '${member_row}'")"

cleanup() {
  psql_in_db >/dev/null 2>&1 <<SQL || true
begin;
set local session_replication_role = replica;
update public.ledger set name = '${ledger_name}' where id = '${ledger_id}';
update public.ledger_member set role = '${member_role}' where id = '${member_row}';
delete from public.ledger_activity where ledger_id = '${ledger_id}'
  and created_at > now() - interval '1 hour';
delete from public.ledger_invite li using public.ledger_placeholder_member p
where p.id = li.placeholder_id and p.display_name like '${marker}%';
delete from public.ledger_invite where ledger_id = '${ledger_id}' and placeholder_id is null
  and created_at > now() - interval '1 hour';
delete from public.ledger_placeholder_member where display_name like '${marker}%';
delete from public.import_job where file_name like '${marker}%';
delete from public.merchant where name like '${marker}%';
delete from public.recurring_entry where name like '${marker}%';
delete from public.ledger_entity_activity_state s where s.target_type = 'recurring'
  and not exists (select 1 from public.recurring_entry e where e.id = s.target_id);
delete from public.ledger_entity_activity_state where ledger_id = '${ledger_id}'
  and target_type in ('ledger', 'member', 'invite');
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'ledger', l.id, l.id, public.ledger_setting_activity_snapshot('ledger', l.id), pg_current_xact_id()
from public.ledger l where l.id = '${ledger_id}';
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'member', lm.id, lm.ledger_id, public.ledger_setting_activity_snapshot('member', lm.id), pg_current_xact_id()
from public.ledger_member lm where lm.ledger_id = '${ledger_id}';
insert into public.ledger_entity_activity_state (target_type, target_id, ledger_id, snapshot, tx_id)
select 'invite', li.id, li.ledger_id, public.ledger_setting_activity_snapshot('invite', li.id), pg_current_xact_id()
from public.ledger_invite li where li.ledger_id = '${ledger_id}';
commit;
SQL
}
trap cleanup EXIT
cleanup

failures=0
check() {
  local description="$1" expected="$2" actual="$3"
  if [[ "${expected}" == "${actual}" ]]; then
    echo "ok - ${description}"
  else
    echo "not ok - ${description}（期望 ${expected}，实际 ${actual}）"
    failures=$((failures + 1))
  fi
}

latest_target() {
  query "select t.target_type || ':' || t.change || ':' || coalesce(t.summary -> 'after' ->> 'name', t.summary -> 'before' ->> 'name')
         from public.ledger_activity a
         join public.ledger_activity_target t on t.activity_id = a.id
         where a.ledger_id = '${ledger_id}' order by a.created_at desc, a.id desc limit 1"
}
activity_count() {
  query "select count(*) from public.ledger_activity where ledger_id = '${ledger_id}'"
}

# 账本设置：改名记一条，不能撤回
run_as "${owner_id}" "update public.ledger set name = '${marker}账本' where id = '${ledger_id}';" >/dev/null
check "账本改名记一条 update" "ledger:update:${marker}账本" "$(latest_target)"
check "账本设置只记录、不能撤回" "unsupported" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1) -> 0 -> 'targets' -> 0 ->> 'undoStatus';")"
check "按账本筛选能找到" "ledger" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1, null, null, null, 'ledger') -> 0 -> 'targets' -> 0 ->> 'targetType';")"
undo_result="$(run_as "${owner_id}" "select public.undo_ledger_activity((select id from public.ledger_activity where ledger_id = '${ledger_id}' order by created_at desc limit 1))::text;" 2>&1 || true)"
check "撤回账本设置被拒绝" "yes" "$(grep -q "activity_undo_unavailable" <<<"${undo_result}" && echo yes || echo no)"

# 与快照无关的列（更新时间等）不记录
count_before="$(activity_count)"
run_as "${owner_id}" "update public.ledger set updated_at = now() where id = '${ledger_id}';" >/dev/null
check "只改更新时间不记录" "${count_before}" "$(activity_count)"

# 成员：改角色
run_as "${owner_id}" "select public.update_ledger_member_settings('${ledger_id}', '${member_id}',
  coalesce(s.display_name, au.display_name), s.display_color, 'viewer')
  from public.app_user au
  left join public.ledger_member_display_setting s on s.ledger_id = '${ledger_id}' and s.user_id = au.id
  where au.id = '${member_id}';" >/dev/null
check "改成员角色记一条 update" "member:update" "$(latest_target | cut -d: -f1,2)"
check "摘要带改后的角色" "viewer" \
  "$(query "select t.summary -> 'after' ->> 'role' from public.ledger_activity_target t where t.target_id = '${member_row}' order by t.activity_id limit 1")"

# 邀请：新增 → 取消
placeholder_id="$(run_as "${owner_id}" "select public.create_ledger_placeholder_member('${ledger_id}', '${marker}小明');")"
invite_id="$(run_as "${owner_id}" "select invite_id from public.create_ledger_invite_v2('${ledger_id}', 'member', '${placeholder_id}');")"
check "邀请记一条 create，名称是待邀请成员" "invite:create:${marker}小明" "$(latest_target)"
run_as "${owner_id}" "select public.revoke_ledger_invite('${ledger_id}', '${invite_id}');" >/dev/null
check "取消邀请记一条 delete" "invite:delete:${marker}小明" "$(latest_target)"

# 导入：进行中建的商家不逐个记录；结束时写一条摘要；重试后再结束只更新这一条
job_id="$(run_as "${owner_id}" "insert into public.import_job (ledger_id, created_by, source, file_name, status)
  values ('${ledger_id}', '${owner_id}', 'excel', '${marker}.xlsx', 'running') returning id;")"
count_before="$(activity_count)"
run_as "${owner_id}" "select public.create_merchant_with_tags('${ledger_id}', '${marker}导入商家', null, null, null, array[]::uuid[]);" >/dev/null
check "导入进行中建的商家不记录" "${count_before}" "$(activity_count)"
run_as "${owner_id}" "update public.import_job set status = 'completed', finished_at = now(), success_count = 12, failure_count = 1
  where id = '${job_id}';" >/dev/null
check "导入结束记一条 import:create" "import:create:${marker}.xlsx" "$(latest_target)"
check "按记录筛选也能找到导入" "import" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1, null, null, null, 'transaction_record') -> 0 -> 'targets' -> 0 ->> 'targetType';")"
count_before="$(activity_count)"
run_as "${owner_id}" "update public.import_job set status = 'running', finished_at = null where id = '${job_id}';" >/dev/null
run_as "${owner_id}" "update public.import_job set status = 'completed', finished_at = now(), success_count = 13, failure_count = 0
  where id = '${job_id}';" >/dev/null
check "重试后再结束不新增，只更新笔数" "${count_before}|13" \
  "$(activity_count)|$(query "select summary -> 'after' ->> 'successCount' from public.ledger_activity_target where target_id = '${job_id}'")"
run_as "${owner_id}" "update public.import_job set undo_started_at = now(), undone_at = now() where id = '${job_id}';" >/dev/null
check "撤回导入记一条 import:delete" "import:delete:${marker}.xlsx" "$(latest_target)"

# 定期记账：新增 → 改名 → 关闭 → 只改生成起始日不记录 → 删除
recurring_id="$(run_as "${owner_id}" "insert into public.recurring_entry (ledger_id, created_by, frequency, day_of_month, holiday_country, due_action, start_date, generate_from, template, name)
  values ('${ledger_id}', '${owner_id}', 'monthly', 25, 'jp', 'remind', current_date, current_date, '{\"type\": \"expense\"}', '${marker}房租') returning id;")"
check "新增定期记账记一条 create" "recurring:create:${marker}房租" "$(latest_target)"
check "定期记账只记录、不能撤回" "unsupported" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1) -> 0 -> 'targets' -> 0 ->> 'undoStatus';")"
check "按定期记账筛选能找到" "recurring" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1, null, null, null, 'recurring') -> 0 -> 'targets' -> 0 ->> 'targetType';")"
check "快照写出日期规则与记什么" "25|expense" \
  "$(query "select (t.after -> 'schedule' ->> 'dayOfMonth') || '|' || (t.after -> 'content' ->> 'type') from public.ledger_activity_target t where t.target_id = '${recurring_id}'")"
run_as "${owner_id}" "update public.recurring_entry set enabled = false where id = '${recurring_id}';" >/dev/null
check "关闭记一条 update，改后 enabled=false" "recurring:update|false" \
  "$(latest_target | cut -d: -f1,2)|$(query "select t.after ->> 'enabled' from public.ledger_activity_target t join public.ledger_activity a on a.id = t.activity_id
    where t.target_id = '${recurring_id}' order by a.created_at desc limit 1")"
count_before="$(activity_count)"
run_as "${owner_id}" "update public.recurring_entry set generate_from = current_date + 1 where id = '${recurring_id}';" >/dev/null
check "只改生成起始日不记录" "${count_before}" "$(activity_count)"
run_as "${owner_id}" "update public.recurring_entry set template = '{\"type\": \"income\"}' where id = '${recurring_id}';" >/dev/null
check "改记什么记一条 update" "recurring:update" "$(latest_target | cut -d: -f1,2)"
run_as "${owner_id}" "delete from public.recurring_entry where id = '${recurring_id}';" >/dev/null
check "删除定期记账记一条 delete" "recurring:delete:${marker}房租" "$(latest_target)"

if [[ "${failures}" -gt 0 ]]; then
  echo "${failures} 项失败" >&2
  exit 1
fi
echo "全部通过"
