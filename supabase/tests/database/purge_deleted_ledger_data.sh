#!/usr/bin/env bash
# #1437：删除满 7 天的记录、以及没被用到的商家 / 分类 / 账户等由每天的清理彻底删除（每一步分开提交）。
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
readonly account_id="00000000-0000-4000-8000-000000000041"
readonly parent_a="00000000-0000-4000-8000-000000005020"
readonly category_id="00000000-0000-4000-8000-000000005021"
readonly marker="#1437清理"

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

initial_balances=""

cleanup() {
  psql_in_db >/dev/null 2>&1 <<SQL || true
begin;
set local session_replication_role = replica;
${initial_balances}
delete from public.ledger_activity where ledger_id = '${ledger_id}'
  and created_at > now() - interval '1 hour';
delete from public.recurring_entry where name like '${marker}%';
delete from public.transaction_payment p using public.transaction_record tr
where tr.id = p.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_item ti using public.transaction_record tr
where tr.id = ti.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_record where note like '${marker}%';
delete from public.merchant_alias ma using public.merchant m
where m.id = ma.merchant_id and m.name like '${marker}%';
delete from public.merchant where name like '${marker}%';
delete from public.merchant_tags where name like '${marker}%';
delete from public.category where name like '${marker}%' and parent_id is not null;
delete from public.category where name like '${marker}%';
delete from public.account_holder h using public.account a where a.id = h.account_id and a.name like '${marker}%';
delete from public.account where name like '${marker}%';
delete from public.account_name_scope s where not exists (select 1 from public.account a where a.id = s.account_id);
delete from public.ledger_entity_activity_state s
where s.target_type in ('merchant', 'category', 'account')
  and not exists (select 1 from public.merchant m where m.id = s.target_id)
  and not exists (select 1 from public.category c where c.id = s.target_id)
  and not exists (select 1 from public.account a where a.id = s.target_id);
commit;
SQL
}
trap cleanup EXIT
cleanup
# 测试会改动账户余额；结束时恢复成开始时的余额。
initial_balances="$(psql_in_db -A -t -q -c "select format('update public.account set current_balance = %s where id = %L;', current_balance, id)
  from public.account where id = '${account_id}'" | tr -d '\r')"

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

exists() {
  query "select exists (select 1 from public.$1 where id = '$2')"
}

create_merchant() {
  run_as "${owner_id}" "select public.create_merchant_with_tags('${ledger_id}', '${marker}$1', null, null, null, array[]::uuid[]);"
}

create_record() {
  run_as "${owner_id}" "select public.create_transaction(
  '${ledger_id}', 'expense', '2099-07-01 00:00:00+00',
  jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '$2')),
  jsonb_build_array(jsonb_build_object('accountId', '$3')),
  '$1', '${marker} 记录', array[]::uuid[]
);"
}

delete_record() {
  run_as "${owner_id}" "select public.void_transaction('${ledger_id}', '$1');" >/dev/null
}

# 把删除时间改到 8 天前，并把这些操作记录移出撤回期限（模拟时间经过）。
age() {
  query "update public.$1 set archived_at = now() - interval '8 days' where id = '$2' and is_archived" >/dev/null
}
age_record() {
  query "update public.transaction_record set deleted_at = now() - interval '8 days' where id = '$1'" >/dev/null
}
age_activities() {
  query "update public.ledger_activity set created_at = now() - interval '8 days'
         where ledger_id = '${ledger_id}' and created_at > now() - interval '1 hour'" >/dev/null
}

purge() {
  query "select public.purge_deleted_ledger_data()::text" >/dev/null
}

# ── 准备 ──────────────────────────────────────────────────────────────
merchant_unused="$(create_merchant 没用到)"
merchant_used="$(create_merchant 有记录)"
merchant_old_deleted="$(create_merchant 只有旧删除记录)"
merchant_recent_deleted="$(create_merchant 只有新删除记录)"
merchant_recurring="$(create_merchant 定期记账)"
merchant_alias_owner="$(create_merchant 有别名)"
alias_id="$(query "insert into public.merchant_alias (merchant_id, alias, created_by, updated_by, is_archived, archived_at, archived_by)
  values ('${merchant_alias_owner}', '${marker}旧别名', '${owner_id}', '${owner_id}', true, now(), '${owner_id}') returning id")"

record_used="$(create_record "${merchant_used}" "${category_id}" "${account_id}")"
record_old="$(create_record "${merchant_old_deleted}" "${category_id}" "${account_id}")"
record_recent="$(create_record "${merchant_recent_deleted}" "${category_id}" "${account_id}")"
delete_record "${record_old}"
delete_record "${record_recent}"
adjustment_old="$(run_as "${owner_id}" "select public.create_balance_adjustment_transaction('${ledger_id}', '${account_id}', 500, '2099-07-02 00:00:00+00', '${marker} 余额变更');")"
delete_record "${adjustment_old}"

parent_old="$(run_as "${owner_id}" "insert into public.category (ledger_id, parent_id, type, name, created_by)
  values ('${ledger_id}', null, 'expense', '${marker}大', '${owner_id}') returning id;")"
child_old="$(run_as "${owner_id}" "insert into public.category (ledger_id, parent_id, type, name, created_by)
  values ('${ledger_id}', '${parent_old}', 'expense', '${marker}小', '${owner_id}') returning id;")"
category_used="$(run_as "${owner_id}" "insert into public.category (ledger_id, parent_id, type, name, created_by)
  values ('${ledger_id}', '${parent_a}', 'expense', '${marker}有记录', '${owner_id}') returning id;")"
record_category="$(create_record "${merchant_used}" "${category_used}" "${account_id}")"

account_unused="$(run_as "${owner_id}" "insert into public.account (ledger_id, name, type, currency, created_by, updated_by)
  values ('${ledger_id}', '${marker}账户', 'cash', 'JPY', '${owner_id}', '${owner_id}') returning id;")"
query "insert into public.account_holder (ledger_id, account_id, user_id, role, created_by, updated_by)
  values ('${ledger_id}', '${account_unused}', '${owner_id}', 'owner', '${owner_id}', '${owner_id}')" >/dev/null

tag_id="$(run_as "${owner_id}" "select public.create_merchant_tag('${ledger_id}', '${marker}标签', 'store');")"

query "insert into public.recurring_entry (ledger_id, created_by, frequency, day_of_month, holiday_country, due_action,
  start_date, generate_from, template, name)
  values ('${ledger_id}', '${owner_id}', 'monthly', 1, 'jp', 'remind', '2099-01-01', '2099-01-01',
  jsonb_build_object('type', 'expense', 'merchantId', '${merchant_recurring}'), '${marker}规则')" >/dev/null

# 全部删除（归档），之后移到 8 天前
for merchant in "${merchant_unused}" "${merchant_used}" "${merchant_old_deleted}" "${merchant_recent_deleted}" "${merchant_recurring}"; do
  run_as "${owner_id}" "update public.merchant set is_archived = true, archived_at = now(), archived_by = '${owner_id}' where id = '${merchant}';" >/dev/null
done
run_as "${owner_id}" "update public.category set is_archived = true, archived_at = now(), archived_by = '${owner_id}'
  where id in ('${parent_old}', '${child_old}', '${category_used}');" >/dev/null
run_as "${owner_id}" "update public.account set is_archived = true, archived_at = now(), archived_by = '${owner_id}' where id = '${account_unused}';" >/dev/null
run_as "${owner_id}" "select public.archive_merchant_tag('${ledger_id}', '${tag_id}');" >/dev/null
age_activities
for merchant in "${merchant_unused}" "${merchant_used}" "${merchant_old_deleted}" "${merchant_recent_deleted}" "${merchant_recurring}"; do
  age merchant "${merchant}"
done
for category in "${parent_old}" "${child_old}" "${category_used}"; do
  age category "${category}"
done
age account "${account_unused}"
age merchant_tags "${tag_id}"
age merchant_alias "${alias_id}"
age_record "${record_old}"
age_record "${adjustment_old}"
# 删除不满 7 天的记录：只把删除时间改成 6 天前
query "update public.transaction_record set deleted_at = now() - interval '6 days' where id = '${record_recent}'" >/dev/null

# 撤回期限内的操作里用到的商家：记录从 A 换成 B 后删除 A
merchant_in_activity="$(create_merchant 操作里用到)"
merchant_replacement="$(create_merchant 换成的)"
record_switch="$(create_record "${merchant_in_activity}" "${category_id}" "${account_id}")"
age_activities
run_as "${owner_id}" "update public.transaction_record set merchant_id = '${merchant_replacement}' where id = '${record_switch}';" >/dev/null
query "update public.merchant set is_archived = true, archived_at = now() - interval '8 days', archived_by = '${owner_id}' where id = '${merchant_in_activity}'" >/dev/null

balance_before="$(query "select current_balance from public.account where id = '${account_id}'")"
purge

# ── 结果 ──────────────────────────────────────────────────────────────
check "删除满 7 天的记录彻底删除" "false|0|0" \
  "$(query "select exists (select 1 from public.transaction_record where id = '${record_old}')
            || '|' || (select count(*) from public.transaction_item where transaction_record_id = '${record_old}')
            || '|' || (select count(*) from public.transaction_payment where transaction_record_id = '${record_old}')")"
check "删除满 7 天的余额变更彻底删除" "f" "$(exists transaction_record "${adjustment_old}")"
check "删除不满 7 天的记录保留" "t" "$(exists transaction_record "${record_recent}")"
check "有效记录不受影响" "t" "$(exists transaction_record "${record_used}")"
check "账户余额不变" "${balance_before}" "$(query "select current_balance from public.account where id = '${account_id}'")"

check "没被用到的商家彻底删除" "f" "$(exists merchant "${merchant_unused}")"
check "有记录的商家保留" "t" "$(exists merchant "${merchant_used}")"
check "只被删除满 7 天的记录用到的商家，记录清掉后一起删除" "f" "$(exists merchant "${merchant_old_deleted}")"
check "被删除不满 7 天的记录用到的商家保留" "t" "$(exists merchant "${merchant_recent_deleted}")"
check "定期记账用到的商家保留" "t" "$(exists merchant "${merchant_recurring}")"
check "撤回期限内的操作里用到的商家保留" "t" "$(exists merchant "${merchant_in_activity}")"
check "删除满 7 天的别名彻底删除" "f" "$(exists merchant_alias "${alias_id}")"
check "商家分类彻底删除" "f" "$(exists merchant_tags "${tag_id}")"
check "大分类与小分类都彻底删除" "f|f" "$(exists category "${parent_old}")|$(exists category "${child_old}")"
check "有记录的分类保留" "t" "$(exists category "${category_used}")"
check "没被用到的账户与持有人彻底删除" "f|0" \
  "$(exists account "${account_unused}")|$(query "select count(*) from public.account_holder where account_id = '${account_unused}'")"
check "彻底删除的商家不留操作记录快照" "0" \
  "$(query "select count(*) from public.ledger_entity_activity_state where target_id = '${merchant_unused}'")"
check "彻底删除不写操作记录" "0" \
  "$(query "select count(*) from public.ledger_activity_target where target_id in ('${record_old}', '${merchant_unused}') and change = 'delete'
            and activity_id in (select id from public.ledger_activity where created_at > now() - interval '1 hour')")"

# 记录删除满 7 天后，再跑一次：之前保留的商家也会清掉
age_record "${record_recent}"
age_activities
purge
check "记录也满 7 天后，商家在下一次清理时删除" "f|f" \
  "$(exists transaction_record "${record_recent}")|$(exists merchant "${merchant_recent_deleted}")"
check "撤回期限过后，操作里用到的商家也删除" "f" "$(exists merchant "${merchant_in_activity}")"

check "每天的清理带上彻底删除的结果" "true" \
  "$(query "select (public.cleanup_ledger_activity() ? 'purged')::text")"

if [[ "${failures}" -gt 0 ]]; then
  echo "${failures} 项失败" >&2
  exit 1
fi
echo "全部通过"
