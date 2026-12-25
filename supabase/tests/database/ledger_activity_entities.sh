#!/usr/bin/env bash
# #1324 第二步：商家 / 分类 / 账户的操作记录与撤回（每一步分开提交）。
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
readonly account2_id="00000000-0000-4000-8000-000000000050"
readonly merchant_id="00000000-0000-4000-8000-000000001001"
readonly category_id="00000000-0000-4000-8000-000000005021"
readonly marker="#1324实体"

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
readonly parent_a="00000000-0000-4000-8000-000000005020"
readonly parent_b="00000000-0000-4000-8000-000000005028"

initial_balances=""

cleanup() {
  psql_in_db >/dev/null 2>&1 <<SQL || true
begin;
set local session_replication_role = replica;
${initial_balances}
delete from public.ledger_activity where ledger_id = '${ledger_id}'
  and created_at > now() - interval '1 hour';
delete from public.transaction_payment p using public.transaction_record tr
where tr.id = p.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_item ti using public.transaction_record tr
where tr.id = ti.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_record where note like '${marker}%';
delete from public.ledger_entity_activity_state s
where s.target_id in (
  select id from public.merchant where name like '${marker}%'
  union all select id from public.category where name like '${marker}%'
);
delete from public.merchant_tag_links l using public.merchant_tags mt
where mt.id = l.tag_id and mt.name like '${marker}%';
delete from public.ledger_entity_activity_state s
where s.target_id in (select id from public.merchant_tags where name like '${marker}%');
delete from public.merchant_tags where name like '${marker}%';
delete from public.merchant_alias ma using public.merchant m
where m.id = ma.merchant_id and m.name like '${marker}%';
delete from public.merchant_alias where alias like '${marker}%';
delete from public.merchant where name like '${marker}%';
delete from public.category where name like '${marker}%';
update public.account set name = '${account_name}', is_archived = false, archived_at = null, archived_by = null
where id = '${account_id}';
commit;
SQL
}
account_name="$(query "select name from public.account where id = '${account_id}'")"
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

latest_activity() {
  query "select a.id from public.ledger_activity a
         join public.ledger_activity_target t on t.activity_id = a.id
         where t.target_id = '$1' order by a.created_at desc, a.id desc limit 1"
}

undo() {
  run_as "$1" "select public.undo_ledger_activity('$2')::text;"
}

create_merchant() {
  run_as "${owner_id}" "select public.create_merchant_with_tags('${ledger_id}', '${marker}$1', null, null, null, array[]::uuid[]);"
}

create_category() {
  run_as "${owner_id}" "insert into public.category (ledger_id, parent_id, type, name, created_by)
    values ('${ledger_id}', '$2', 'expense', '${marker}$1', '${owner_id}') returning id;"
}

create_record() {
  run_as "${owner_id}" "select public.create_transaction(
  '${ledger_id}', 'expense', '2099-07-01 00:00:00+00',
  jsonb_build_array(jsonb_build_object('amount', 100, 'categoryId', '$2')),
  jsonb_build_array(jsonb_build_object('accountId', '${account_id}')),
  '$1', '${marker} 记录', array[]::uuid[]
);"
}

# 商家：新增 → 改名 → 撤回改名
merchant_a="$(create_merchant 甲)"
check "新增商家记一条 create" "create|${marker}甲" \
  "$(query "select change || '|' || (summary -> 'after' ->> 'name') from public.ledger_activity_target where target_id = '${merchant_a}'")"
run_as "${owner_id}" "update public.merchant set name = '${marker}甲2' where id = '${merchant_a}';" >/dev/null
rename_activity="$(latest_activity "${merchant_a}")"
check "改名记一条 update" "update" \
  "$(query "select change from public.ledger_activity_target where activity_id = '${rename_activity}'")"
check "普通成员不能撤回商家的修改" "forbidden" \
  "$(run_as "${member_id}" "select public.load_ledger_activities('${ledger_id}', 1) -> 0 -> 'targets' -> 0 ->> 'undoStatus';")"
undo "${owner_id}" "${rename_activity}" >/dev/null
check "撤回后名称恢复" "${marker}甲" "$(query "select name from public.merchant where id = '${merchant_a}'")"

# 排序不算修改
before_count="$(query "select count(*) from public.ledger_activity_target where target_id = '${merchant_a}'")"
run_as "${owner_id}" "update public.merchant set sort_order = sort_order + 1 where id = '${merchant_a}';" >/dev/null
check "改排序不记录" "${before_count}" \
  "$(query "select count(*) from public.ledger_activity_target where target_id = '${merchant_a}'")"

# 商家合并 → 撤回
merchant_b="$(create_merchant 乙)"
record_id="$(create_record "${merchant_a}" "00000000-0000-4000-8000-000000005021")"
run_as "${owner_id}" "select public.merge_merchants('${ledger_id}', '${merchant_a}', '${merchant_b}', '${marker}甲');" >/dev/null
merge_activity="$(latest_activity "${merchant_a}")"
check "合并商家：两个商家与记录合成一条操作" "merchant:delete,merchant:update,transaction_record:update" \
  "$(query "select string_agg(target_type || ':' || change, ',' order by target_type, change)
            from public.ledger_activity_target where activity_id = '${merge_activity}'")"
check "按商家筛选能找到合并" "${merge_activity}" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1, null, null, null, 'merchant') -> 0 ->> 'id';")"
check "撤回合并成功" '{"undone": 3, "skipped": 0}' "$(undo "${owner_id}" "${merge_activity}")"
check "撤回后被合并的商家恢复、名称不变" "false|${marker}甲" \
  "$(query "select is_archived || '|' || name from public.merchant where id = '${merchant_a}'")"
check "撤回后目标商家名称恢复、多出的别名归档" "${marker}乙|0" \
  "$(query "select m.name || '|' || (select count(*) from public.merchant_alias ma where ma.merchant_id = m.id and not ma.is_archived)
            from public.merchant m where m.id = '${merchant_b}'")"
check "撤回后记录回到原商家" "${merchant_a}" \
  "$(query "select merchant_id from public.transaction_record where id = '${record_id}'")"

# 分类：合并 → 撤回；移动 → 撤回
category_1="$(create_category 小1 "${parent_a}")"
category_2="$(create_category 小2 "${parent_a}")"
record2_id="$(create_record "${merchant_b}" "${category_1}")"
run_as "${owner_id}" "select public.merge_categories('${ledger_id}', '${category_2}', '${category_1}');" >/dev/null
category_merge="$(latest_activity "${category_1}")"
check "合并分类：分类归档与记录改分类合成一条" "category:delete,transaction_record:update" \
  "$(query "select string_agg(target_type || ':' || change, ',' order by target_type, change)
            from public.ledger_activity_target where activity_id = '${category_merge}'")"
undo "${owner_id}" "${category_merge}" >/dev/null
check "撤回后分类恢复、明细回到原分类" "false|${category_1}" \
  "$(query "select c.is_archived || '|' || ti.category_id from public.category c, public.transaction_item ti
            where c.id = '${category_1}' and ti.transaction_record_id = '${record2_id}'")"

siblings="$(query "select string_agg(id::text, ',' order by sort_order, id) from public.category
                   where parent_id = '${parent_b}' and not is_archived")"
run_as "${owner_id}" "select public.move_category_to_parent('${ledger_id}', '${category_2}', '${parent_b}', string_to_array('${siblings},${category_2}', ',')::uuid[]);" >/dev/null
move_activity="$(latest_activity "${category_2}")"
undo "${owner_id}" "${move_activity}" >/dev/null
check "撤回移动后回到原大分类" "${parent_a}" \
  "$(query "select parent_id from public.category where id = '${category_2}'")"

# 账户：改名 + 归档 → 撤回
run_as "${owner_id}" "update public.account set name = '${marker}账户' where id = '${account_id}';" >/dev/null
account_rename="$(latest_activity "${account_id}")"
run_as "${owner_id}" "update public.account set is_archived = true, archived_at = now(), archived_by = '${owner_id}' where id = '${account_id}';" >/dev/null
account_archive="$(latest_activity "${account_id}")"
check "归档账户记一条 delete" "delete" \
  "$(query "select change from public.ledger_activity_target where activity_id = '${account_archive}'")"
check "之后又被归档的改名不能撤回" "changed" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 2) -> 1 -> 'targets' -> 0 ->> 'undoStatus';")"
undo "${owner_id}" "${account_archive}" >/dev/null
undo "${owner_id}" "${account_rename}" >/dev/null
check "撤回归档与改名后账户恢复" "false|${account_name}" \
  "$(query "select is_archived || '|' || name from public.account where id = '${account_id}'")"

# 撤回新增 = 归档
create_activity="$(query "select activity_id from public.ledger_activity_target where target_id = '${merchant_b}' and change = 'create'")"
query "update public.ledger_entity_activity_state set snapshot = (select after from public.ledger_activity_target where activity_id = '${create_activity}' and target_id = '${merchant_b}') where target_id = '${merchant_b}'" >/dev/null
undo "${owner_id}" "${create_activity}" >/dev/null
check "撤回新增商家后商家被归档" "t" \
  "$(query "select is_archived from public.merchant where id = '${merchant_b}'")"

# 商家分类（#1437）：删除记一条、撤回后分类与商家关联都恢复
tag_id="$(run_as "${owner_id}" "select public.create_merchant_tag('${ledger_id}', '${marker}标签', 'store');")"
check "新增商家分类记一条 create" "create" \
  "$(query "select change from public.ledger_activity_target where target_id = '${tag_id}'")"
run_as "${owner_id}" "insert into public.merchant_tag_links (merchant_id, tag_id) values ('${merchant_a}', '${tag_id}');" >/dev/null
run_as "${owner_id}" "select public.archive_merchant_tag('${ledger_id}', '${tag_id}');" >/dev/null
tag_delete="$(latest_activity "${tag_id}")"
check "删除商家分类与去掉关联的商家合成一条" "merchant:update,merchant_tag:delete" \
  "$(query "select string_agg(target_type || ':' || change, ',' order by target_type, change)
            from public.ledger_activity_target where activity_id = '${tag_delete}'")"
check "按商家筛选能找到删除商家分类，商家分类排在前面" "merchant_tag" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 1, null, null, null, 'merchant') -> 0 -> 'targets' -> 0 ->> 'targetType';")"
check "撤回删除商家分类成功" '{"undone": 2, "skipped": 0}' "$(undo "${owner_id}" "${tag_delete}")"
check "撤回后商家分类恢复、商家重新关联" "false|1" \
  "$(query "select mt.is_archived || '|' || (select count(*) from public.merchant_tag_links l where l.tag_id = mt.id and l.merchant_id = '${merchant_a}')
            from public.merchant_tags mt where mt.id = '${tag_id}'")"

if [[ "${failures}" -gt 0 ]]; then
  echo "${failures} 项失败" >&2
  exit 1
fi
echo "全部通过"
