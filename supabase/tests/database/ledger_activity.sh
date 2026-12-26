#!/usr/bin/env bash
# #1324：操作记录在事务提交时捕获，所以每一步都要分开提交，不能放进 pgTAP 的单个事务。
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
readonly marker="#1324 操作记录"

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
delete from public.transaction_payment p using public.transaction_record tr
where tr.id = p.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_item ti using public.transaction_record tr
where tr.id = ti.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_attachment ta using public.transaction_record tr
where tr.id = ta.transaction_record_id and tr.note like '${marker}%';
delete from public.transaction_record where note like '${marker}%';
commit;
SQL
}
trap cleanup EXIT
cleanup
# 测试会改动账户余额；结束时恢复成开始时的余额。
initial_balances="$(psql_in_db -A -t -q -c "select string_agg(format('update public.account set current_balance = %s where id = %L;', current_balance, id), ' ')
  from public.account where id in ('${account_id}', '${account2_id}')" | tr -d '\r')"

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

create_sql() {
  echo "select public.create_transaction(
  '${ledger_id}', 'expense', '2099-07-01 00:00:00+00',
  jsonb_build_array(jsonb_build_object('amount', $1, 'categoryId', '${category_id}')),
  jsonb_build_array(jsonb_build_object('accountId', '${account_id}')),
  '${merchant_id}', '${marker} $2', array[]::uuid[]
);"
}

update_sql() {
  echo "select public.update_transaction(
  '${ledger_id}', '$1', 'expense', '2099-07-02 00:00:00+00',
  jsonb_build_array(jsonb_build_object('amount', $2, 'categoryId', '${category_id}')),
  jsonb_build_array(jsonb_build_object('accountId', '$3')),
  '${merchant_id}', '${marker} $4', array[]::uuid[]
);"
}

balance() {
  query "select current_balance from public.account where id = '$1'"
}

latest_activity() {
  query "select a.id from public.ledger_activity a
         join public.ledger_activity_target t on t.activity_id = a.id
         where t.target_id = '$1' order by a.created_at desc, a.id desc limit 1"
}

undo() {
  run_as "$1" "select public.undo_ledger_activity('$2')::text;"
}

start_balance="$(balance "${account_id}")"

# 新增
record_id="$(run_as "${owner_id}" "$(create_sql 1000 新增)")"
create_activity="$(latest_activity "${record_id}")"
check "新增记录写入一条操作记录" "create|${owner_id}" \
  "$(query "select t.change || '|' || a.actor_user_id from public.ledger_activity a
            join public.ledger_activity_target t on t.activity_id = a.id where a.id = '${create_activity}'")"
check "摘要里有金额与商家" "1000|${merchant_id}" \
  "$(query "select (summary -> 'after' ->> 'amount')::numeric::integer || '|' || (summary -> 'after' ->> 'merchantId')
            from public.ledger_activity_target where activity_id = '${create_activity}'")"

# 修改 → 撤回修改
run_as "${owner_id}" "$(update_sql "${record_id}" 2500 "${account2_id}" 修改后)" >/dev/null
update_activity="$(latest_activity "${record_id}")"
check "修改记录写入改前改后" "update|1000|2500" \
  "$(query "select change || '|' || (summary -> 'before' ->> 'amount')::numeric::integer || '|' || (summary -> 'after' ->> 'amount')::numeric::integer
            from public.ledger_activity_target where activity_id = '${update_activity}'")"
check "列表里显示可以撤回" "ok" \
  "$(run_as "${owner_id}" "select public.load_ledger_activities('${ledger_id}', 5) -> 0 -> 'targets' -> 0 ->> 'undoStatus';")"

undo_result="$(undo "${owner_id}" "${update_activity}")"
check "撤回修改成功" '{"undone": 1, "skipped": 0}' "${undo_result}"
check "撤回后金额、账户、备注恢复成改前" "1000.00|${account_id}|${marker} 新增" \
  "$(query "select ti.amount || '|' || p.account_id || '|' || tr.note
            from public.transaction_record tr
            join public.transaction_item ti on ti.transaction_record_id = tr.id
            join public.transaction_payment p on p.transaction_record_id = tr.id
            where tr.id = '${record_id}'")"
check "撤回后余额恢复" "$(query "select ${start_balance} - 1000")" "$(balance "${account_id}")"
check "原操作标为已撤回" "${owner_id}" \
  "$(query "select undone_by from public.ledger_activity where id = '${update_activity}'")"
check "撤回本身也记一条，并指向原操作" "${update_activity}" \
  "$(query "select undo_of from public.ledger_activity where id = '$(latest_activity "${record_id}")'")"
check "已撤回的不能再撤回" "activity_undo_done" \
  "$(undo "${owner_id}" "${update_activity}" 2>&1 | grep -o 'activity_undo_done' | head -n 1 || true)"

# 之后又被改过 → 不能撤回
run_as "${owner_id}" "$(update_sql "${record_id}" 1200 "${account_id}" 第一次)" >/dev/null
first_edit="$(latest_activity "${record_id}")"
run_as "${member_id}" "select 1;" >/dev/null
run_as "${owner_id}" "$(update_sql "${record_id}" 1300 "${account_id}" 第二次)" >/dev/null
check "之后又被改过的操作显示 changed" "changed" \
  "$(query "select public.ledger_activity_target_undo_status(a, t)
     from public.ledger_activity a join public.ledger_activity_target t on t.activity_id = a.id
     where a.id = '${first_edit}'")"
check "之后又被改过的操作不能撤回" "activity_undo_unavailable" \
  "$(undo "${owner_id}" "${first_edit}" 2>&1 | grep -o 'activity_undo_unavailable' | head -n 1 || true)"

# 删除 → 撤回删除
before_delete_balance="$(balance "${account_id}")"
run_as "${owner_id}" "select public.void_transaction('${ledger_id}', '${record_id}');" >/dev/null
delete_activity="$(latest_activity "${record_id}")"
check "删除记录写入 delete" "delete" \
  "$(query "select change from public.ledger_activity_target where activity_id = '${delete_activity}'")"
undo "${owner_id}" "${delete_activity}" >/dev/null
check "撤回删除后记录恢复有效" "active" \
  "$(query "select status from public.transaction_record where id = '${record_id}'")"
check "撤回删除后余额重新计入" "${before_delete_balance}" "$(balance "${account_id}")"

# 撤回新增 = 删除这笔
second_id="$(run_as "${owner_id}" "$(create_sql 300 撤回新增)")"
undo "${owner_id}" "$(latest_activity "${second_id}")" >/dev/null
check "撤回新增后记录被删除" "deleted" \
  "$(query "select status from public.transaction_record where id = '${second_id}'")"

# 转账的修改也能撤回
transfer_id="$(run_as "${owner_id}" "select public.create_transfer_transaction('${ledger_id}', '2099-07-03 00:00:00+00', 400, '${account_id}', '${account2_id}', '${marker} 转账');")"
run_as "${owner_id}" "select public.update_transfer_transaction('${ledger_id}', '${transfer_id}', '2099-07-04 00:00:00+00', 700, '${account2_id}', '${account_id}', '${marker} 转账改');" >/dev/null
undo "${owner_id}" "$(latest_activity "${transfer_id}")" >/dev/null
check "撤回转账修改后金额与方向恢复" "400.00|${account_id}|${account2_id}" \
  "$(query "select max(ti.amount) || '|' || max(ti.account_id::text) filter (where ti.balance_delta < 0) || '|' || max(ti.account_id::text) filter (where ti.balance_delta > 0)
            from public.transaction_item ti where ti.transaction_record_id = '${transfer_id}'")"

# 修改时删掉的照片，撤回后放回去，并从存储待删队列移除
photo_record="$(run_as "${owner_id}" "$(create_sql 80 照片)")"
photo_id="$(query "select gen_random_uuid()")"
query "insert into public.transaction_attachment (id, ledger_id, status, storage_path, thumbnail_path, byte_size, width, height, created_by)
  values ('${photo_id}', '${ledger_id}', 'uploaded', '${ledger_id}/${photo_id}.jpg', '${ledger_id}/${photo_id}_thumb.jpg', 100, 10, 10, '${owner_id}')" >/dev/null
run_as "${owner_id}" "$(update_sql "${photo_record}" 80 "${account_id}" 照片 | sed "s/array\[\]::uuid\[\]/array['${photo_id}']::uuid[]/")" >/dev/null
run_as "${owner_id}" "$(update_sql "${photo_record}" 80 "${account_id}" 照片删掉)" >/dev/null
check "修改删掉照片后进入存储待删队列" "1" \
  "$(query "select count(*) from public.transaction_attachment_storage_deletion where storage_path = '${ledger_id}/${photo_id}.jpg'")"
undo "${owner_id}" "$(latest_activity "${photo_record}")" >/dev/null
check "撤回后照片放回记录" "${photo_record}" \
  "$(query "select transaction_record_id from public.transaction_attachment where id = '${photo_id}'")"
check "撤回后照片不再待删" "0" \
  "$(query "select count(*) from public.transaction_attachment_storage_deletion where storage_path = '${ledger_id}/${photo_id}.jpg'")"
query "delete from public.transaction_attachment where id = '${photo_id}'; delete from public.transaction_attachment_storage_deletion where storage_path like '${ledger_id}/${photo_id}%'" >/dev/null

# 一个事务里的多笔 = 一条操作
batch_activity="$(run_as "${owner_id}" "select $(create_sql 10 批量A | sed 's/^select //; s/;$//'), $(create_sql 20 批量B | sed 's/^select //; s/;$//');
select 1;" >/dev/null; latest_activity "$(query "select id from public.transaction_record where note = '${marker} 批量A'")")"
check "同一事务的多笔记录合成一条操作" "2" \
  "$(query "select count(*) from public.ledger_activity_target where activity_id = '${batch_activity}'")"

# 普通成员不能撤回别人记录上的操作
check "普通成员看别人的记录显示 forbidden" "forbidden" \
  "$(run_as "${member_id}" "select public.load_ledger_activities('${ledger_id}', 1) -> 0 -> 'targets' -> 0 ->> 'undoStatus';")"
check "普通成员撤回别人的记录被跳过" "activity_undo_unavailable" \
  "$(undo "${member_id}" "${batch_activity}" 2>&1 | grep -o 'activity_undo_unavailable' | head -n 1 || true)"

# 批量删除（#1327）= 一条操作，撤回时一起恢复
batch_a="$(query "select id from public.transaction_record where note = '${marker} 批量A'")"
batch_b="$(query "select id from public.transaction_record where note = '${marker} 批量B'")"
run_as "${owner_id}" "select count(*) from public.void_transactions('${ledger_id}', array['${batch_a}', '${batch_b}']::uuid[]);" >/dev/null
batch_delete_activity="$(latest_activity "${batch_a}")"
check "批量删除合成一条操作，两笔都是 delete" "2" \
  "$(query "select count(*) from public.ledger_activity_target where activity_id = '${batch_delete_activity}' and change = 'delete'")"
undo "${owner_id}" "${batch_delete_activity}" >/dev/null
check "撤回批量删除后两笔都恢复" "2" \
  "$(query "select count(*) from public.transaction_record where id in ('${batch_a}', '${batch_b}') and status = 'active'")"

# 导入的记录不逐笔记录
job_id="$(query "insert into public.import_job (ledger_id, created_by, source, file_name, status)
                 values ('${ledger_id}', '${owner_id}', 'excel', '${marker}.xlsx', 'running') returning id")"
imported_id="$(run_as "${owner_id}" "$(create_sql 50 导入)")"
query "insert into public.import_job_unit (job_id, seq, unit) values ('${job_id}', 0, '{}'::jsonb)" >/dev/null
query "update public.import_job_unit set transaction_record_id = '${imported_id}', status = 'succeeded' where job_id = '${job_id}'" >/dev/null
check "导入的记录写回导入单元后，新增操作被删掉" "0" \
  "$(query "select count(*) from public.ledger_activity_target where target_id = '${imported_id}'")"
query "delete from public.import_job where id = '${job_id}'" >/dev/null

# 清理：快照只留 7 天，摘要留 90 天
query "update public.ledger_activity set created_at = now() - interval '8 days' where id = '${create_activity}'" >/dev/null
query "update public.ledger_activity set created_at = now() - interval '91 days' where id = '${delete_activity}'" >/dev/null
query "select public.cleanup_ledger_activity()" >/dev/null
check "过了撤回期限的快照被清空、摘要保留" "true|true" \
  "$(query "select (before is null and after is null) || '|' || (summary is not null)
            from public.ledger_activity_target where activity_id = '${create_activity}'")"
check "超过 90 天的操作记录被删除" "0" \
  "$(query "select count(*) from public.ledger_activity where id = '${delete_activity}'")"

# 按天分组（#1455）：每天的条数与只读某一天
old_day="$(query "select ((now() - interval '8 days') at time zone 'Asia/Tokyo')::date")"
check "每天的条数里有 8 天前那天，条数与那天的操作一致" \
  "$(query "select count(*) from public.ledger_activity
            where ledger_id = '${ledger_id}' and (created_at at time zone 'Asia/Tokyo')::date = '${old_day}'")" \
  "$(run_as "${owner_id}" "select elem ->> 'count' from jsonb_array_elements(
      public.load_ledger_activity_day_counts('${ledger_id}')) elem where elem ->> 'day' = '${old_day}';")"
check "只读 8 天前那天：包含那天的操作，没有别的日子" "true|true" \
  "$(run_as "${owner_id}" "select bool_or(elem ->> 'id' = '${create_activity}') || '|'
      || bool_and(((elem ->> 'createdAt')::timestamptz at time zone 'Asia/Tokyo')::date = '${old_day}')
      from jsonb_array_elements(public.load_ledger_activities('${ledger_id}', 20, p_day => '${old_day}')) elem;")"
check "时区无效时报错" "invalid_time_zone" \
  "$(run_as "${owner_id}" "select public.load_ledger_activity_day_counts('${ledger_id}', p_time_zone => 'Nowhere/City');" 2>&1 | grep -o 'invalid_time_zone' | head -n 1 || true)"
check "不是账本成员不能读每天的条数" "ledger_forbidden" \
  "$(run_as "00000000-0000-4000-8000-0000000009ff" "select public.load_ledger_activity_day_counts('${ledger_id}');" 2>&1 | grep -o 'ledger_forbidden' | head -n 1 || true)"

if [[ "${failures}" -gt 0 ]]; then
  echo "${failures} 项失败" >&2
  exit 1
fi
echo "全部通过"
