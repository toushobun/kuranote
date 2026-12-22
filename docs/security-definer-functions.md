# SECURITY DEFINER 函数安全规范

## 适用范围

本规范适用于 `supabase/migrations` 中由应用维护的 PostgreSQL `SECURITY DEFINER` 函数。目标是避免可写 schema 中的同名对象劫持，并确保 Supabase 扩展函数在 `extensions` schema 下稳定解析。

## 基线规则

1. 应用表、视图和函数必须使用完整 schema 限定名，例如 `public.ledger`、`public.current_user_can_manage_ledger()`、`auth.uid()`。
2. `search_path` 只包含函数实际需要的可信 schema，且 `pg_catalog` 必须显式置前。
3. 不默认加入 `public`。确有需要时，PR 必须说明原因，并确认该 schema 不可由非受信角色写入。
4. `pg_temp` 必须显式置于最后，避免临时对象优先解析。
5. 扩展函数优先使用 `extensions` schema 显式限定，例如 `extensions.digest()`、`extensions.gen_random_bytes()`，不依赖隐式解析。
6. 已应用的历史 migration 不回改，整改一律使用新的向前 migration。
7. 调整 `search_path` 时不得顺带改变函数签名、业务逻辑、RLS 语义、owner 或 EXECUTE 权限。

## 普通函数模板

```sql
create or replace function public.example_function(p_ledger_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
    return exists (
        select 1
        from public.ledger l
        where l.id = p_ledger_id
          and l.owner_user_id = auth.uid()
    );
end;
$$;
```

## 依赖 extensions 的函数模板

优先显式限定扩展函数，`search_path` 仍保持最小集合：

```sql
create or replace function public.example_token()
returns text
language sql
security definer
set search_path = pg_catalog, pg_temp
as $$
    select pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');
$$;
```

只有扩展对象无法显式限定、对应 schema 已确认可信，并且 PR 正文记录了原因和风险时，才允许使用以下例外：

```sql
set search_path = pg_catalog, extensions, pg_temp
```

不得为了省略 `public.` 或 `auth.` 前缀而把应用 schema 加入 `search_path`。

## 既存函数盘点方法

盘点以 migrations 全量回放后的 `pg_catalog.pg_proc` 为准，按最终函数签名去重，不把历史上的多次 `create or replace` 重复计数：

```sql
select
    p.oid::regprocedure as function_signature,
    pg_catalog.pg_get_userbyid(p.proowner) as owner,
    p.proacl as execute_acl,
    p.proconfig as runtime_config
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef
order by p.oid::regprocedure::text;
```

同时通过 `pg_catalog.pg_get_functiondef()` 检查函数体中的应用对象和扩展对象引用，并搜索 `src/**`、`app/**` 中的 Supabase RPC 调用点、数据库 trigger、RLS policy 和函数间调用。

## Issue #435 盘点结果

- Issue #435 当时最终生效的 `SECURITY DEFINER` 函数共 41 个；随着后续功能补充（含 Issue #567 新增的 1 个），当前 schema snapshot 共 49 个。
- 36 个函数原为 `search_path = public`，由 `20260722093000_harden_security_definer_search_path.sql` 向前整改。
- 5 个函数原本已使用 `pg_catalog, pg_temp`，保持不变。
- 整改后 41 个函数全部使用 `pg_catalog, pg_temp`。
- Issue #551 新增的函数中现存的 3 个 `SECURITY DEFINER` 函数（`apply_transaction_item_links`、`load_transaction_group_summaries_with_special_status`、`validate_linked_transaction_item_mutation`）也直接声明 `pg_catalog, pg_temp`；`validate_transaction_item_special_status` 为默认 `SECURITY INVOKER`。
- `prevent_disable_special_status_with_active_items` 直接声明 `pg_catalog, pg_temp`，并仅由账本开关更新触发器调用。
- `load_frequent_transaction_category_counts` 直接声明 `pg_catalog, pg_temp`，撤销 `PUBLIC` / `anon` 的 EXECUTE 并仅授权 `authenticated`。Issue #1056 因无调用方已删除该函数。
- 全部函数 owner 均为 `postgres`，本次不修改 owner。
- 函数体中的应用表、视图和应用函数均已使用 `public.*` / `auth.*` 完整限定名，未发现依赖隐式 `public` 解析的对象引用。
- `create_ledger_invite_v2`、`get_ledger_invite_preview`、`accept_ledger_invite` 依赖 pgcrypto，并已显式调用 `extensions.digest()` / `extensions.gen_random_bytes()`。
- 应用侧 RPC 调用点全部位于 `src/internal/**`，未发现前端直接调用这些 RPC。
- EXECUTE ACL 仅记录现状，本 Issue 不调整与 `search_path` 无关的授权设计。表中的“默认 PUBLIC EXECUTE”表示快照中没有对应的显式 `REVOKE`，不是本次新增权限。

### Issue #598 / #606 / #605 收尾同步

- #598 PR1～PR5 没有新增 `SECURITY DEFINER` 函数数量，但重写了 `apply_transaction_item_links`、`clear_transaction_item_income_links`、`validate_linked_transaction_item_mutation`、`prevent_disable_special_status_with_active_items` 的报销关联表、冻结防线与开关语义；#606 再次重写 `apply_transaction_item_links` 的退款分支，将退款从多目标比例分摊收敛为收入侧单目标。最终函数数量和权限仍以当前 schema snapshot 为准。
- `apply_transaction_item_links` 的新建关联路径统一先锁定账本行；#606 后报销和退款都只锁定各自的单个目标支出，因此正式新建路径的锁顺序统一为 `ledger → target`。#605 已解除按目标剩余可核销金额截断关联金额的规则，目标锁不再用于计算 `LEAST(收入金额, 剩余额度)`，而是继续用于保证同一目标上的关联写入、状态重算与并发一致性。#574 仍需要把清关联 / 编辑路径同步收敛到这一顺序，避免形成 `target → ledger` 的反向等待。
- `clear_transaction_item_income_links` 已使用 `transaction_item_reimbursement_link` / `transaction_item_refund_link` 清理收入侧关联，不再依赖 `settled_by_item_id`；最终清单不再保留任何依赖该旧字段的 `SECURITY DEFINER` 函数。
- `validate_linked_transaction_item_mutation` 与 `prevent_disable_special_status_with_active_items` 均已按新报销 / 退款关联结构判断活跃关联，owner、`search_path` 与 EXECUTE 边界没有扩大。

| 函数                                                    | 整改前 search_path    | extensions 依赖                                        | owner / EXECUTE 现状               | 调用方                                                                                                                                                                                                                                                              |
| ------------------------------------------------------- | --------------------- | ------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accept_ledger_invitation`                              | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 未发现现行调用点                                                                                                                                                                                                                                                    |
| `accept_ledger_invite`                                  | `pg_catalog, pg_temp` | `extensions.digest()`                                  | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerInviteRepository.ts`                                                                                                                                                                                                     |
| `apply_account_balance_delta`                           | `public`              | 无                                                     | PUBLIC 撤销；service_role          | 函数：`create_transaction`、`create_transfer_transaction`、`update_transaction`、`update_transfer_transaction`、`void_transaction`                                                                                                                                  |
| `apply_transaction_item_links`                          | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销                        | 函数：`create_transaction`、`update_transaction`；在同一事务内建立或重建报销与退款关联                                                                                                                                                                              |
| `assign_ledger_member_default_display_color`            | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`ledger_member_assign_default_display_color`                                                                                                                                                                                                                |
| `cleanup_ledger_member_display_setting_on_member_leave` | `public`              | 无                                                     | 默认 PUBLIC EXECUTE                | 触发器：`ledger_member_display_setting_cleanup_on_member_leave`                                                                                                                                                                                                     |
| `clear_transaction_item_income_links`                   | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；无应用角色            | 函数：`update_transaction`                                                                                                                                                                                                                                          |
| `create_account_with_holders`                           | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/account/repository/accountRepository.ts`                                                                                                                                                                                                         |
| `create_ledger_invite_v2`                               | `pg_catalog, pg_temp` | `extensions.digest()`, `extensions.gen_random_bytes()` | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerInviteRepository.ts`                                                                                                                                                                                                     |
| `create_ledger_with_owner`                              | `public`              | 无                                                     | PUBLIC 撤销                        | 函数：`create_ledger_with_owner_settings`                                                                                                                                                                                                                           |
| `create_ledger_with_owner_settings`                     | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerRepository.ts`                                                                                                                                                                                                           |
| `create_transaction`                                    | `public`              | 无                                                     | 默认 PUBLIC EXECUTE；authenticated | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |
| `create_transfer_transaction`                           | `public`              | 无                                                     | 默认 PUBLIC EXECUTE；authenticated | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |
| `current_app_user_is_active`                            | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RLS：3 条                                                                                                                                                                                                                                                           |
| `current_user_can_manage_ledger`                        | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 函数：`create_ledger_invite_v2`、`enforce_ledger_management_permission`、`enforce_ledger_member_management_permission`、`enforce_merchant_alias_management_permission`、`list_pending_ledger_invites`、`revoke_ledger_invite`；RLS：16 条                           |
| `current_user_can_manage_member_display_setting`        | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RLS：2 条                                                                                                                                                                                                                                                           |
| `current_user_can_mutate_transaction`                   | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 函数：`enforce_transaction_child_permission`、`enforce_transaction_record_permission`；RLS：5 条                                                                                                                                                                    |
| `current_user_can_write_ledger`                         | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 函数：`create_account_with_holders`、`create_transaction`、`create_transfer_transaction`、`enforce_transaction_record_permission`、`update_account_with_holders`、`update_transaction`、`update_transfer_transaction`、`void_transaction`；RLS：1 条                |
| `current_user_has_ledger_role`                          | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 函数：`current_user_can_manage_ledger`、`current_user_can_write_ledger`                                                                                                                                                                                             |
| `current_user_is_active_ledger_member`                  | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | 函数：`load_transaction_group_summaries_with_special_status`；RLS：12 条                                                                                                                                                                                            |
| `enforce_ledger_management_permission`                  | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`account_holder_require_management_permission`、`account_require_management_permission`、`budget_require_management_permission`、`category_require_management_permission`、`ledger_require_management_permission`、`merchant_require_management_permission` |
| `enforce_ledger_member_management_permission`           | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`ledger_member_require_management_permission`                                                                                                                                                                                                               |
| `enforce_merchant_alias_management_permission`          | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`merchant_alias_require_management_permission`                                                                                                                                                                                                              |
| `enforce_transaction_child_permission`                  | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`transaction_item_require_write_permission`                                                                                                                                                                                                                 |
| `enforce_transaction_record_permission`                 | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`transaction_record_require_write_permission`                                                                                                                                                                                                               |
| `get_ledger_invite_preview`                             | `pg_catalog, pg_temp` | `extensions.digest()`                                  | PUBLIC 撤销；anon/authenticated    | RPC：`src/internal/ledger/repository/ledgerInvitePreviewRepository.ts`                                                                                                                                                                                              |
| `get_next_ledger_member_display_color`                  | `public`              | 无                                                     | PUBLIC 撤销                        | 函数：`assign_ledger_member_default_display_color`                                                                                                                                                                                                                  |
| `handle_new_auth_user`                                  | `public`              | 无                                                     | 默认 PUBLIC EXECUTE                | 触发器：`on_auth_user_created`                                                                                                                                                                                                                                      |
| `initialize_ledger_default_data`                        | `public`              | 无                                                     | PUBLIC 撤销                        | 函数：`create_ledger_with_owner`                                                                                                                                                                                                                                    |
| `is_email_registered`                                   | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；仅 service_role       | RPC：`src/internal/auth/repository/authSecurityRepository.ts`                                                                                                                                                                                                       |
| `list_pending_ledger_invites`                           | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerInviteRepository.ts`                                                                                                                                                                                                     |
| `load_transaction_group_summaries_with_special_status`  | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |
| `normalize_transaction_record_type_for_compat`          | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`transaction_record_normalize_type_for_compat`                                                                                                                                                                                                              |
| `prevent_disable_special_status_with_active_items`      | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销                        | 触发器：`ledger_validate_special_status_disable`                                                                                                                                                                                                                    |
| `prevent_used_category_type_change`                     | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`category_prevent_used_type_change`                                                                                                                                                                                                                         |
| `reorder_categories`                                    | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；仅 authenticated      | RPC：`src/internal/category/repository/categoryRepository.ts`                                                                                                                                                                                                       |
| `revoke_ledger_invite`                                  | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerInviteRepository.ts`                                                                                                                                                                                                     |
| `update_account_with_holders`                           | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/account/repository/accountRepository.ts`                                                                                                                                                                                                         |
| `update_ledger_member_settings`                         | `public`              | 无                                                     | PUBLIC 撤销；authenticated         | RPC：`src/internal/ledger/repository/ledgerSettingsRepository.ts`                                                                                                                                                                                                   |
| `update_transaction`                                    | `public`              | 无                                                     | 默认 PUBLIC EXECUTE；authenticated | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |
| `update_transfer_transaction`                           | `public`              | 无                                                     | 默认 PUBLIC EXECUTE；authenticated | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |
| `validate_ledger_member_display_setting_member`         | `public`              | 无                                                     | 默认 PUBLIC EXECUTE                | 触发器：`ledger_member_display_setting_validate_member`                                                                                                                                                                                                             |
| `validate_linked_transaction_item_mutation`             | `pg_catalog, pg_temp` | 无                                                     | PUBLIC 撤销                        | 触发器：`transaction_item_freeze_linked_mutation`、`transaction_item_prevent_linked_delete`                                                                                                                                                                         |
| `validate_transaction_item_category_shape`              | `public`              | 无                                                     | PUBLIC 撤销                        | 触发器：`transaction_item_validate_category_shape`                                                                                                                                                                                                                  |
| `void_transaction`                                      | `public`              | 无                                                     | 默认 PUBLIC EXECUTE；authenticated | RPC：`src/internal/transaction/repository/transactionRepository.ts`                                                                                                                                                                                                 |

## Issue #801：占位模型与账户持有人

本次新增和修改的 SECURITY DEFINER 函数均固定 `search_path = pg_catalog, pg_temp`，应用对象使用完整 schema 限定名，操作人取自 `auth.uid()`。

| 函数                                                                                                   | 变更与权限边界                                                                                                                          |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `create_ledger_placeholder_member(uuid,text)`                                                          | 创建未认领占位，规范化重名返回 `placeholder_name_conflict`。                                                                            |
| `rename_ledger_placeholder_member(uuid,uuid,text)`                                                     | 只更新未认领占位的姓名；已认领返回 `placeholder_already_claimed`。                                                                      |
| `delete_ledger_placeholder_member(uuid,uuid)`                                                          | 拒绝含归档账户在内的持有引用；无引用时撤销邀请、清 token、解除已撤销邀请关联后删除占位，引用冲突返回 `placeholder_in_use`。             |
| `ensure_ledger_placeholder_members(uuid,text[])`                                                       | 全部姓名先校验，在同一事务内去重、创建或复用，返回规范化姓名与占位 ID。                                                                 |
| `lock_ledger_placeholder_management(uuid)`                                                             | 仅内部调用，先核验权限，再锁定未归档账本并复核 active owner/admin。                                                                     |
| `validate_account_holder_active_member()`                                                              | 改为内部 SECURITY DEFINER 触发器，以便在客户端无占位写权限时锁定并校验占位；保留真实 active 用户/成员校验，拒绝变更持有行的账户或账本。 |
| `sync_account_name_scope(uuid)`                                                                        | 内部投影同时保存真实用户和占位 ID；仍禁止客户端与 service_role 调用或直接访问投影表。                                                   |
| `create_account_with_holders`、`update_account_with_holders`、`update_account_with_balance_adjustment` | 删除旧签名后增加末尾可选 `p_placeholder_id uuid default null`，重设授权且不保留重载；创建保留初始余额记录，编辑保留单事务余额调整。     |

四个管理 RPC 及三个账户 RPC 仅向 authenticated 授予 EXECUTE，RPC 内独立要求 active owner/admin。内部锁定与触发器函数撤销 PUBLIC、anon、authenticated、service_role 的 EXECUTE。`normalize_ledger_placeholder_name(text)` 和 `lock_account_holder_placeholders(uuid,uuid,uuid)` 为内部 SECURITY INVOKER 辅助函数，同样撤销客户端及 service_role 的 EXECUTE。

锁顺序为账本 → 旧、新占位（按 ID）→ 涉及的成员 → 账户。账户编辑取得账户锁后复核原占位引用，变化时返回 SQLSTATE `40001`、detail `account_holder_changed`，整个编辑回滚。姓名比较与部分唯一索引统一使用 `collate "C"`；预期姓名冲突仅精确匹配 `ledger_placeholder_member_unclaimed_name_unique` 后转换稳定 detail，不暴露约束名称。

`account_name_scope.test.sql` 在真实 Supabase 上覆盖 CHECK/FK、RLS、RPC、邀请字段约束，并以 dblink 双会话验证同名创建、批量复用、改名与模拟认领、直接 DML 引用锁和编辑旧引用复核；`initial_balance_adjustment.test.sql` 覆盖占位账户的初始余额及事务回滚。未增加邀请绑定或接受 RPC，也未增加认领权限例外。

## Issue #802：占位绑定邀请与原子认领

本次修改的 SECURITY DEFINER 函数继续固定 `search_path = pg_catalog, pg_temp`，应用对象使用完整 schema 限定名，操作人只取 `auth.uid()`。没有新增函数，也没有修改 RLS policy、`current_user_has_ledger_role` / `current_user_can_manage_ledger` / `current_user_can_write_ledger` 或三个账户 RPC。

| 函数                                      | 变更与权限边界                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_ledger_invite_v2(uuid,text,uuid)` | 删除旧 `(uuid,text)` 签名后增加末尾可选 `p_placeholder_id uuid default null`，返回列增加 `placeholder_id`；撤销 PUBLIC、anon、authenticated、service_role 后仅授予 authenticated。匿名分支的校验顺序与错误码不变；绑定分支取得账本锁（归档账本同样返回 `ledger_not_found`）后复核管理权限，再锁定占位并校验归属、未认领与没有有效绑定邀请，部分唯一索引 `ledger_invite_one_pending_placeholder` 冲突精确转换为 `placeholder_invite_pending`。 |
| `revoke_ledger_invite(uuid,uuid)`         | 签名与授权不变；先锁账本行（不附加归档判断，归档账本上的撤销仍允许），再锁绑定的占位和邀请。撤销清空 token，保留历史 `placeholder_id`。                                                                                                                                                                                                                                                                                                       |
| `accept_ledger_invite(text)`              | 返回列增加 `placeholder_id`，删除后重建并仅授予 authenticated。匿名与绑定邀请都按账本 → 占位 → 邀请 → 成员 → 账户（按 ID）加锁；绑定分支依次处理幂等重放、已有成员冲突、经 `app.allow_ledger_invite_accept` 通道插入成员（不使用 UPSERT）、写入接受状态、迁移全部持有行、立即检查名称唯一约束并写入认领标记。`result` 取值为 `joined` / `already_member` / `claimed`。                                                                        |
| `enforce_ledger_management_permission()`  | 在账户余额 GUC 分支之后新增认领窄分支，只放行满足全部条件的 `account_holder` UPDATE（见下文），不依赖任何 GUC；其他表及 INSERT / DELETE 判断不变。继续撤销 PUBLIC、anon、authenticated、service_role 的 EXECUTE。                                                                                                                                                                                                                             |
| `list_pending_ledger_invites(uuid)`       | 返回列增加 `placeholder_id`，删除后重建并仅授予 authenticated；过滤条件、成员校验与 token 可见性不变。                                                                                                                                                                                                                                                                                                                                        |
| `get_ledger_invite_preview(text)`         | 返回列增加 `is_placeholder_bound`、`placeholder_display_name`，删除后重建并仅授予 anon / authenticated。只有未撤销、未接受、账本未归档且占位未认领的绑定邀请返回 true 与实时显示名，其他情况返回 false / null；不返回 `claimed_by`、账户或金额。                                                                                                                                                                                              |

认领窄分支只有在以下条件全部满足时才放行，否则继续走 owner/admin 判断：

- 表为 `account_holder`、操作为 UPDATE，旧行 `placeholder_id` 非空，新行 `placeholder_id` 为空且 `user_id = auth.uid()`、`updated_by = auth.uid()`；
- 除 `user_id`、`placeholder_id`、`updated_by`、`updated_at` 外，新旧行其余列（含 id、ledger_id、account_id、role、share_ratio、created_by、created_at）完全一致；
- 存在同账本、同占位、`accepted_by = auth.uid()` 且 `accepted_at` 非空的邀请，该占位 `claimed_by` 仍为空；
- 接受者是该账本 active 成员且 `app_user.status = 'active'`。

该分支不识别调用方是 RPC 还是直接 DML，生效条件完全是数据状态：存在当前用户已接受的该占位绑定邀请，而该占位的 `claimed_by` 仍为空。这种“邀请已接受、占位未认领”的中间状态无法被单独提交：

- `accepted_at / accepted_by` 只由 `accept_ledger_invite` 写入，它在同一事务内先写接受状态，再迁移全部持有行，最后写 `claimed_by / claimed_at`；任一步失败整个事务回滚，因此已提交的数据只会是“未接受且未认领”或“已接受且已认领”。
- 中间状态只存在于接受事务内部，其他事务按 MVCC 看不到；接受事务持有账本与占位锁，并发的占位管理、账户编辑与直接 DML 引用都要等待它结束。
- 客户端对 `ledger_invite`、`ledger_placeholder_member` 没有写权限，无法伪造接受状态或清空认领标记；对 `account_holder` 也没有 UPDATE 权限，且 `account_holder_update_admin` 仍要求 owner/admin。

因此客户端无法单独构造触发该分支的数据状态，只有 `accept_ledger_invite` 事务内部会满足条件；接受者也不会因认领获得账户或持有人的管理权限。绕过 RPC、拥有表权限的数据库维护角色可以人为制造该状态（数据库测试即以此单独验证分支条件），这属于运维操作而非客户端路径。

锁顺序统一为账本 → 占位 → 邀请 → 成员 → 账户（按 ID）。接受者可能是 member / viewer，因此接受 RPC 不复用要求 owner/admin 的 `lock_ledger_placeholder_management`，而是在函数内直接 `for update`。`account_active_name_unique` 为延迟约束，接受 RPC 在迁移后立即检查，并只在约束名精确匹配时转换为 `placeholder_claim_account_name_conflict`（SQLSTATE `23505`）；并发插入成员命中 `ledger_member_not_removed_user_unique` 时转换为 `placeholder_claim_existing_member`。任一步失败时整个事务回滚。

`ledger_invite_placeholder_claim.test.sql` 在真实 Supabase 上覆盖签名与授权、匿名邀请回归、绑定邀请唯一、撤销后重建、已有成员拒绝、member / viewer 认领后的权限、含归档账户的全量迁移、失败回滚、幂等重放、窄分支绕过与预览字段，并以 dblink 多会话验证并发生成、索引兜底、接受与撤销竞争、匿名接受的账本锁，以及认领持锁期间的占位改名与账户编辑（均等锁后返回 `placeholder_already_claimed`，数据保持认领结果）。

## Issue #809：邀请必须绑定待邀请成员

项目尚未上线，不再支持新建匿名邀请。本次只修改 `create_ledger_invite_v2` 的函数体并新增一条表级 CHECK，没有新增函数，也没有修改其他 RPC、RLS policy 或权限函数。

| 对象                                      | 变更与权限边界                                                                                                                                                                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_ledger_invite_v2(uuid,text,uuid)` | 签名、返回列与授权不变（`create or replace`，仍仅授予 authenticated）。在角色与管理权限校验之后，`p_placeholder_id` 为 NULL 时返回 SQLSTATE `22023`、detail `placeholder_required`；原绑定分支的锁顺序、校验与错误码原样保留。        |
| `ledger_invite`                           | 新增 `ledger_invite_pending_requires_placeholder`：`placeholder_id is not null or accepted_at is not null or revoked_at is not null`。已撤销邀请（`delete_ledger_placeholder_member` 会解除其关联）与已接受的历史匿名邀请仍允许为空。 |

migration 在新增 CHECK 之前，把残留的匿名待接受邀请（`placeholder_id`、`accepted_at`、`revoked_at` 均为空）写入 `revoked_at = now()`、`revoked_by = inviter_user_id` 并清空 `invite_token`。`accept_ledger_invite` 的匿名分支不做修改，现在只剩历史数据能走到。

`ledger_invite_placeholder_claim.test.sql` 改为断言匿名生成返回 `placeholder_required`、CHECK 拒绝直接插入或置空未绑定的待接受邀请、删除占位时解除已撤销邀请关联仍可用，并用维护角色构造的历史匿名邀请验证原接受分支；并发场景 5 改为绑定邀请的接受等待账本锁。烟雾测试改为先创建待邀请成员再生成绑定邀请并认领。

## Issue #811：认领沿用待邀请名字与成员重名检查

同一账本内「未认领待邀请成员名字」与「active 成员有效显示名」不能相同。有效显示名为 `coalesce(nullif(btrim(ledger_member_display_setting.display_name), ''), btrim(app_user.display_name))`；比较口径与占位名字一致，去除首尾空白后按 `collate "C"` 精确比较，不做大小写折叠。只统计 `ledger_member.status = 'active'` 且 `app_user.status = 'active'` 的成员。本次没有修改表结构、RLS policy 或授权。

| 对象                                                      | 变更与权限边界                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ledger_active_member_display_name_exists(uuid,text)`     | 新增内部 SECURITY INVOKER SQL 函数，固定 `search_path = pg_catalog, pg_temp`，撤销 PUBLIC、anon、authenticated、service_role 的 EXECUTE，只由下列 SECURITY DEFINER RPC 调用。                                                                                                                                                                         |
| `create_ledger_placeholder_member(uuid,text)`             | 签名与授权不变。`lock_ledger_placeholder_management` 取得账本锁后，名字与成员重名时返回 SQLSTATE `23505`、detail `placeholder_name_member_conflict`；与其他待邀请成员重名仍为 `placeholder_name_conflict`。                                                                                                                                           |
| `rename_ledger_placeholder_member(uuid,uuid,text)`        | 签名与授权不变。按账本 → 占位加锁后，名字有变化且与成员重名时返回 `placeholder_name_member_conflict`；改为自身现有名字仍幂等成功。                                                                                                                                                                                                                    |
| `ensure_ledger_placeholder_members(uuid,text[])`          | 签名与授权不变。全部输入规范化后，任一名字与成员重名即返回 `placeholder_name_member_conflict` 并整批回滚，不写入任何占位。                                                                                                                                                                                                                            |
| `update_ledger_member_settings(uuid,uuid,text,text,text)` | 签名与授权不变。输入校验之后、锁成员行之前先 `for update` 锁账本行，锁顺序为账本 → 成员，与占位管理 RPC 一致。新名字（btrim 后）与该成员当前有效显示名不同，且等于同账本某个未认领占位名字时，返回 SQLSTATE `23505`、detail `display_name_placeholder_conflict`；名字不变（只改颜色或角色）时不检查。                                                 |
| `accept_ledger_invite(text)`                              | 签名、返回列与授权不变。绑定分支在写入 `claimed_by / claimed_at` 之后，把接受者在该账本的 `ledger_member_display_setting.display_name` 设为占位名字（只改显示名、保留成员加入时分配的颜色；行不存在时以 `get_next_ledger_member_display_color` 补建）。与认领同一事务，任一步失败整体回滚。匿名分支与幂等重放分支不变，不改 `app_user.display_name`。 |

显示名写入放在认领之后：此时占位已退出未认领名字范围，不会与「成员名不能与未认领占位重名」规则自相矛盾。已知边界：修改账号全局昵称（`app_user.display_name`）会改变没有账本内显示名的成员的有效显示名，本次不做跨账本检查。

`ledger_placeholder_member_name_conflict.test.sql` 在真实 Supabase 上覆盖签名与授权、三个占位 RPC 与成员重名（昵称回退、账本内显示名覆盖、首尾空白、大小写、removed 成员与停用用户、跨账本）、成员改名被拒与名字不变时只改颜色可保存、认领后显示名与幂等重放、认领失败回滚，并以 dblink 双会话验证新建占位与成员改名在账本锁上串行化、后到一方返回稳定错误码。烟雾测试增加认领后显示名断言。

## Issue #808 / #816：占位成员功能遗留问题收尾

本次用 `create or replace` 修改两个函数，签名、返回列与授权不变，没有新增函数，也没有修改表结构、RLS policy 或权限函数。两个函数继续固定 `search_path = pg_catalog, pg_temp`，操作人只取 `auth.uid()`。

| 函数                                                                | 变更与权限边界                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `update_account_with_holders(uuid,uuid,text,text,text,uuid[],uuid)` | 只调整删除旧持有行的条件（#808）：提交「无持有人」（`p_placeholder_id` 为 NULL 且用户数组为空）时，保留「用户持有、且该用户不是同账本 active 成员或不是 active 用户」的行；active 成员与占位的持有行照常删除。提交新的成员或占位时，原持有人（含非活跃成员）照常被替换，单持有人约束不变。三态判断、`account_holder_changed` 复核、锁顺序与名称投影原样保留；`update_account_with_balance_adjustment` 经内部调用获得同样行为。 |
| `get_ledger_invite_preview(text)`                                   | 仅绑定邀请（`placeholder_id` 非空）把「已是成员」判断扩大为该用户在该账本有非 removed 成员行（active 或 invited），与 `accept_ledger_invite` 的 `placeholder_claim_existing_member` 一致；历史匿名邀请仍只看 active。其余字段与判断顺序不变，仍不返回 `claimed_by`、账户或金额，仍授予 anon / authenticated。                                                                                                                  |

并发冲突（SQLSTATE `40P01` 死锁、`40001` 序列化失败，包括接受邀请时的 `account_holder_changed`）没有修改 RPC，由应用层 Repository 在未匹配业务 detail 时按 SQLSTATE 统一转换为可重试的 409。

`placeholder_member_followups.test.sql` 在真实 Supabase 上覆盖签名与授权不变、removed 成员 / 停用用户持有 + 提交无持有人保留、非活跃持有 + 提交成员或占位替换、active 成员与占位持有照常删除、经余额调整 RPC 调用行为一致、名称投影与持有行一致，以及绑定邀请预览对 invited / active / removed / 非成员和历史匿名邀请的结果。

## Issue #395：创建中账本与向导草稿

`ledger` 新增 `setup_status`（`in_progress` / `completed`）、`setup_step`、`setup_draft`。新增与修改的 SECURITY DEFINER 函数继续固定 `search_path = pg_catalog, pg_temp`，应用对象使用完整 schema 限定名，操作人只取 `auth.uid()`。

| 函数                                                       | 变更与权限边界                                                                                                                                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `current_user_can_manage_ledger(uuid)`                     | 签名与授权不变；在原角色判断之外要求账本 `setup_status = 'completed'`。经由它的 RLS、trigger 与 RPC（账户、商家、分类、预算、商家标签、邀请、待邀请成员、ledger 行更新等）统一拒绝创建中账本。 |
| `current_user_can_write_ledger(uuid)`                      | 签名与授权不变；同样要求 completed，交易 RPC 与交易表 trigger 拒绝创建中账本。                                                                                                                 |
| `ledger_setup_is_completed(uuid)`                          | 新增内部辅助函数，仅由上述两个权限函数调用；撤销 PUBLIC、anon、authenticated、service_role 的 EXECUTE。                                                                                        |
| `enforce_ledger_management_permission()`                   | 新增 `ledger` 表 UPDATE 的 `app.allow_ledger_setup_update` 窄分支，只供向导 RPC 更新创建中账本的 ledger 行本身；其他表及判断不变。                                                             |
| `lock_current_user_setup_ledger(uuid)`                     | 新增内部函数：锁定 ledger 行，只接受当前用户为 owner 的未归档创建中账本（否则 `ledger_setup_not_found` / `ledger_setup_not_in_progress`）；撤销全部客户端及 service_role 的 EXECUTE。          |
| `create_ledger_setup(text,text,text,text)`                 | 新增 RPC，仅授予 authenticated。创建创建中账本、owner 成员与成员显示设置；不初始化默认数据，不修改当前账本。部分唯一索引冲突精确转换为 `ledger_setup_in_progress_exists`。                     |
| `update_ledger_setup_basic_info(uuid,text,text,text,text)` | 新增 RPC，仅授予 authenticated。经 `lock_current_user_setup_ledger` 校验后更新账本名、默认货币与当前用户的显示设置。                                                                           |
| `save_ledger_setup_draft(uuid,integer,jsonb)`              | 新增 RPC，仅授予 authenticated。经 `lock_current_user_setup_ledger` 校验后保存步骤（1～5）与 JSON object 草稿，大小上限由 `ledger_setup_draft_max_bytes()` 统一定义。                          |
| `get_current_user_setup_ledger()`                          | 新增 RPC，仅授予 authenticated。只返回当前用户作为 active owner 的未归档创建中账本。                                                                                                           |

`setup_status` / `setup_step` / `setup_draft` 由 SECURITY INVOKER trigger `guard_ledger_setup_state` 保护：completed 账本不可回到创建中；其他修改只有在事务内打开 `app.allow_ledger_setup_update` 时才允许。该 GUC 只由上述 SECURITY DEFINER RPC 在完成 owner 与状态校验后设置，并在更新后立即关闭。

### 完成写入与共用内部函数（实施拆分第 2 项）

| 函数                                                        | 变更与权限边界                                                                                                                                                                                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `complete_ledger_setup(uuid,jsonb)`                         | 新增 RPC，仅授予 authenticated。经 `lock_current_user_setup_ledger` 校验后，同一事务内写入默认分类、账户（币种见下方 #1001 说明、初始余额 0、持有人为当前用户）、商家标签、商家、别名、标签关联与特殊状态开关，再标记 completed 并切换当前账本。 |
| `validate_ledger_setup_completion_payload(jsonb)`           | 新增内部函数：只做通用校验（结构、条数上限、字段长度、账户类型枚举、标签引用存在、名称在 payload 内不重复），失败统一为 `ledger_setup_payload_invalid`。撤销全部客户端及 service_role 的 EXECUTE。                                               |
| `ledger_setup_completion_allows_insert(uuid)`               | 新增内部函数：仅当事务内 `app.ledger_setup_completion_ledger_id` 等于该账本、且账本是当前用户作为 owner 的未归档创建中账本时返回 true。撤销全部客户端及 service_role 的 EXECUTE。                                                                |
| `enforce_ledger_management_permission()`                    | 新增 INSERT 窄分支：`account`、`account_holder`、`category`、`merchant`、`merchant_tags` 的 INSERT 在 `ledger_setup_completion_allows_insert` 为 true 时放行；UPDATE / DELETE 与其他表不变。                                                     |
| `enforce_merchant_alias_management_permission()`            | 同上，新增商家别名 INSERT 窄分支。                                                                                                                                                                                                               |
| `enforce_merchant_tag_link_management_permission()`         | 同上，新增商家标签关联 INSERT 窄分支。                                                                                                                                                                                                           |
| `validate_ledger_basic_info(text,text,text,text)`           | 由 `validate_ledger_setup_basic_info` 改名。币种 / 个性色等基本信息合法值在数据库内只保留这一份，`create_ledger_with_owner_settings`、`create_ledger_setup`、`update_ledger_setup_basic_info` 共用。撤销全部客户端及 service_role 的 EXECUTE。   |
| `bootstrap_ledger_owner_member(uuid,uuid)`                  | 新增内部函数：事务内短暂打开 `app.allow_ledger_owner_bootstrap` 写入首个 owner 成员后立即关闭。`create_ledger_with_owner` 与 `create_ledger_setup` 共用。撤销全部客户端及 service_role 的 EXECUTE。                                              |
| `upsert_ledger_member_display_setting(uuid,uuid,text,text)` | 新增内部函数：写入成员显示名与个性色。`create_ledger_with_owner_settings`、`create_ledger_setup`、`update_ledger_setup_basic_info` 共用。撤销全部客户端及 service_role 的 EXECUTE。                                                              |
| `initialize_ledger_default_categories(uuid,uuid)`           | 新增内部函数：默认大分类 / 小分类初始化，从 `initialize_ledger_default_data_without_merchant_tags` 中抽出，既有初始化与 `complete_ledger_setup` 共用。撤销全部客户端及 service_role 的 EXECUTE。                                                 |
| `update_ledger_setup_basic_info(uuid,text,text,text,text)`  | 默认货币变化时，在同一事务内从草稿移除 `templateCurrency`、`templateVersion`、`accounts`、`merchants`，保留其他内容；货币未变时草稿不动。                                                                                                        |
| `save_ledger_setup_draft(uuid,integer,jsonb)`               | 持有账本行锁时校验草稿的 `templateCurrency` 与账本当前默认货币一致（`ledger_setup_draft_currency_mismatch`）；草稿结构、模板 key 与版本由 Service 校验。                                                                                         |

完成写入的放行方式：写入业务数据时账本仍为 in_progress，`current_user_can_manage_ledger` / `current_user_can_write_ledger` 不放宽。`complete_ledger_setup` 校验 owner 与创建中状态后，把事务内 GUC `app.ledger_setup_completion_ledger_id` 设为该账本 ID，权限 trigger 只对「INSERT + 同一账本 + 当前用户自己的创建中账本」放行；业务数据写完立即清空，再以 `app.allow_ledger_setup_update` 标记 completed。payload 由 Service 根据数据库中的草稿与代码模板生成；owner 直接调用 RPC 时最多向自己的账本写入普通数据，与完成后手动添加等价。

## Issue #875：放弃创建

`abandon_ledger_setup(uuid)` 固定 `search_path = pg_catalog, pg_temp`，仅授予 authenticated；撤销 PUBLIC、anon、service_role 的执行权限。身份取自 `auth.uid()`，先锁定 ledger 行，再检查 active owner、未归档 in_progress、无其他成员（包含 removed / invited）、无占位成员、无任何邀请、无交易及关联；与完成写入串行化。

稳定 detail：`auth_required`、`ledger_setup_not_found`、`ledger_setup_not_in_progress`、`ledger_setup_has_members`、`ledger_setup_has_transactions`。Repository 精确映射稳定业务码，由 Service 转换为认证、未找到或状态冲突异常。非 owner、已归档与不存在统一返回 `ledger_setup_not_found`，锁与权限校验复用 `lock_current_user_setup_ledger`。

清理时设置事务内 `app.ledger_setup_abandonment_ledger_id`，结束立即清空。内部函数 `ledger_setup_abandonment_allows_delete(uuid)` 只接受同一 ID、当前 owner、未归档 in_progress，撤销所有客户端执行权限。仅为 ledger 本体与 ledger_member 的管理 trigger 增加 DELETE 放行分支；不改写商家相关 trigger；RLS、`current_user_can_manage_ledger`、`current_user_can_write_ledger` 不变，客户端仍无法直接 DELETE ledger。外键逐表处理见 [数据库结构维护](database-schema.md)。

## 自动化检查

`npm run db:security-definer:check` 同时检查：

- `supabase/schema_snapshot/current_schema.sql` 中最终生效的全部 `SECURITY DEFINER` 定义。
- 基线 migration 及之后新增的函数定义和 `ALTER FUNCTION ... SET search_path`。
- `search_path` 是否以 `pg_catalog` 开头、以 `pg_temp` 结尾，是否包含 `public` 或未登记 schema。
- 新增函数体是否存在未限定的应用对象引用。
- 常见 pgcrypto 函数是否遗漏 `extensions.` 限定。

检查器使用 `.mjs`，是为了让 Node.js 在 GitHub Actions 中无需 TypeScript 编译或额外运行器即可直接执行；它只依赖 Node.js 标准库，不引入新的构建步骤或 npm 依赖。

`npm run db:security-definer:test` 使用独立 SQL fixture 覆盖安全定义、同文件多函数、缺少 `search_path`、未限定应用对象、未限定 pgcrypto 和不安全 `ALTER FUNCTION`。

静态检查基于 SQL 文本解析与正则扫描，无法可靠理解 `EXECUTE format(...)` 等动态 SQL。当前 49 个函数均未使用动态 SQL；今后如在 `SECURITY DEFINER` 中引入动态 SQL，必须在 PR 中单独说明拼接来源、schema 限定和注入防护，并补充针对该函数的数据库运行时测试，不能仅以静态检查通过作为安全依据。

## 运行时烟雾测试

`Schema snapshot check` 会在本地 Supabase 回放全部 migrations 后执行事务内烟雾测试，覆盖：

- `create_ledger_with_owner_settings` 创建账本及默认数据。
- `create_account_with_holders` 创建账户与持有人，并触发账户初始化和基础数据权限 trigger。
- `create_transaction` 创建交易，验证交易明细、余额同步及交易表 trigger 路径。
- `create_ledger_invite_v2`（未绑定待邀请成员时返回 `placeholder_required`）、`get_ledger_invite_preview`、`accept_ledger_invite` 的 pgcrypto 绑定邀请与认领链路。
- 普通 member 直接修改商家时，`enforce_ledger_management_permission` 必须以 `42501` 拒绝。
- #598 / #606 的 `apply_transaction_item_links`、`validate_linked_transaction_item_mutation`、`prevent_disable_special_status_with_active_items`、`clear_transaction_item_income_links` 由 `scripts/security-definer-smoke-issue-598.sql` 持续验证报销关联、单目标退款关联、冻结、关闭开关防线与受控清理。
- #395 的向导 RPC 与创建中账本边界（不可设为当前账本、拒绝业务写入与邀请、列表排除、状态列保护），以及完成写入（成功写入、跳过、非法 payload 不留数据、非 owner / completed / 未登录被拒、完成后权限恢复、GUC 关闭、修改货币清空模板相关草稿、既有建账本流程不变）由 `scripts/security-definer-smoke-issue-395.sql` 持续验证。

基础 smoke 数据在同一事务中创建并 `ROLLBACK`；#598 / #606 smoke 同样使用独立事务回滚。基础路径已在 PR #494 的数据库验证中实际执行通过，关联路径由当前 schema snapshot check 持续验证。

## 新增或修改函数检查清单

- [ ] 应用对象均使用完整 schema 限定名。
- [ ] `search_path` 以 `pg_catalog` 开头、以 `pg_temp` 结尾。
- [ ] 未无说明地加入 `public` 或其他 schema。
- [ ] 扩展对象使用 `extensions` 显式限定，或在 PR 中记录例外理由。
- [ ] owner 与 EXECUTE 权限符合调用方需求，未扩大权限。
- [ ] RPC 签名、业务逻辑和 RLS 语义未因安全配置调整而改变。
- [ ] 已运行静态检查、schema snapshot check、migration dry-run 和受影响 RPC 烟雾测试。

## Issue #890：删除已有账本

- `delete_ledger(uuid)` 为 SECURITY DEFINER，固定 `search_path = pg_catalog, pg_temp`，仅授予 authenticated；撤销 PUBLIC、anon、service_role。用户只取 `auth.uid()`，先锁账本行；不存在或调用者不是 active 成员时统一返回 `ledger_invalid`（不暴露账本是否存在），是成员但不是 owner 时返回 `ledger_delete_forbidden`，再校验 completed 状态。业务错误通过 detail 精确返回：`auth_required`、`ledger_invalid`、`ledger_delete_forbidden`、`ledger_delete_not_completed`。Repository 复用设置模块 RPC 映射表，Service 另行校验权限与确认名称，并转换应用错误。
- RPC 写入内部 `ledger_deletion_context`（事务 ID、账本 ID、用户 ID），不使用 GUC 标记。`ledger_deletion_allows_delete(uuid)` 为 SECURITY DEFINER、固定 search_path，只返回布尔值，校验当前事务的授权上下文、当前用户与账本 owner / completed 状态。它仅授予 authenticated EXECUTE，供 SECURITY INVOKER 触发器直接调用；上下文表 RLS 开启、无客户端 policy、无应用角色权限，客户端无法写入，因此授权执行也无法伪造放行。删除结束立即清除上下文，异常整体回滚。
- `enforce_ledger_management_permission`、`enforce_ledger_member_management_permission`、`enforce_merchant_alias_management_permission`、`enforce_merchant_tag_link_management_permission`、`enforce_transaction_child_permission`、`enforce_transaction_record_permission` 只新增 DELETE 放行分支，严格限于上述上下文的目标账本。成员删除后仍需删除 ledger，因此授权由事务内已验证的上下文保留，不依赖已删除的成员行。
- `guard_balance_adjustment_item` 的 DELETE 分支允许清理目标账本的余额调整明细；`recalculate_refund_link_target_status` / `recalculate_reimbursement_link_target_status` 在本次 DELETE 时跳过派生状态重算；`refresh_account_name_scope` 跳过持有人删除引发的名称投影重建，投影随后显式删除。原 SECURITY INVOKER 函数保持身份不变；所有触发器统一使用 `tg_op = 'DELETE' and ledger_deletion_allows_delete(...)` 单行判断。INSERT / UPDATE 行为不变。
- `validate_linked_transaction_item_mutation` 保持不变：先删除全部 link 后才删明细，因此无需放宽冻结规则。余额变更由业务 RPC 显式执行，没有明细 DELETE 余额同步触发器；账户随后删除，不做余额 UPDATE。仅针对 UPDATE 的身份、特殊状态、交易撤销等保护保持不变。
- `current_user_can_manage_ledger`、`current_user_can_write_ledger`、RLS、客户端 ledger DELETE 权限均不变。当前账本指针先主动切换，沿用 `validate_app_user_current_ledger` 校验。
- pgTAP 覆盖完整数据清理、权限、状态、当前账本切换与置空、其他账本隔离、非成员不暴露账本存在、直接 DELETE、伪造授权上下文与无上下文放行拒绝，以及末尾失败时原子回滚。外键清单及顺序见 [数据库结构维护](database-schema.md)。

## Issue #911：付款明细与按付款明细更新余额（#834 子 Issue 1）

设计依据见 [`design/issue-834-split-payment.md`](design/issue-834-split-payment.md) 第 3 节。新增与修改的函数继续固定 `search_path = pg_catalog, pg_temp`，应用对象使用完整 schema 限定名，操作人只取 `auth.uid()`。

| 函数                                                                                                                        | 变更与权限边界                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `replace_transaction_payments(uuid,uuid,jsonb,uuid)`                                                                        | 新增 SECURITY DEFINER 内部函数：整组替换付款明细（#914 起不再同步明细账户镜像），并按账户差额调用 `apply_account_balance_delta`。撤销 PUBLIC / anon / authenticated / service_role 的 EXECUTE，只由下列 RPC 调用。                                                             |
| `transaction_payment_account_ids(uuid,jsonb)`                                                                               | 新增 SECURITY INVOKER 内部函数：解析 `p_payments` 的账户（`payment_required` / `account_invalid` / `payment_account_duplicate`），供创建 / 编辑与付款替换共用。撤销全部客户端及 service_role 的 EXECUTE。                                                                      |
| `transaction_record_currency(uuid,uuid)`                                                                                    | 新增 STABLE SECURITY INVOKER 内部函数：普通记录取付款账户币种，转账 / 余额调整取明细账户币种（经 `transaction_account_movement`）。撤销全部客户端及 service_role 的 EXECUTE，只在 SECURITY DEFINER 上下文中调用。                                                              |
| `validate_transaction_record_payments()`                                                                                    | 新增 SECURITY DEFINER 延迟约束触发器函数，挂在 `transaction_payment` / `transaction_item` / `transaction_record` 上（三个触发器同名，便于 `set constraints` 一次切换）。撤销全部客户端及 service_role 的 EXECUTE。                                                             |
| `create_transaction` / `update_transaction`（含 `_locked_impl`）                                                            | `p_account_id uuid` → `p_payments jsonb`。先 `drop function` 旧签名再创建，公开 RPC 仅授予 authenticated，`_locked_impl` 撤销全部客户端执行权限。结束前 `set constraints ... immediate` 让不变量错误在 RPC 内抛出，随后恢复 deferred。                                         |
| `update_linked_transaction_edit`                                                                                            | 新增 `p_payments jsonb`、`p_expected_record_updated_at timestamptz`（NULL 时只做明细级版本校验）；明细不再提交 `accountId`。先锁 ledger 与 record 再进入明细与付款替换。仅授予 authenticated。                                                                                 |
| `update_linked_transaction_item` / `_locked_impl`                                                                           | 去掉 `p_account_id`，不再加账户锁、不再更新余额；账户锁与余额移到记录级付款替换。单独调用改变金额必然在提交时被延迟校验拒绝，因此撤销 authenticated 的 EXECUTE（PUBLIC / anon / service_role 同样撤销），只由 `update_linked_transaction_edit`（SECURITY DEFINER）在内部调用。 |
| `void_transaction_locked_impl`                                                                                              | 账户锁集合与余额回滚改为读 `transaction_account_movement`（普通记录取付款明细）。                                                                                                                                                                                              |
| `apply_transaction_item_links`、`validate_transaction_item_reimbursement_link`、`validate_linked_transaction_item_mutation` | 币种改用 `transaction_record_currency`；冻结触发器去掉账户分支，监听列去掉 `account_id`。                                                                                                                                                                                      |
| `validate_transaction_item_category_shape`                                                                                  | 增加 `balance_delta` 形态校验：普通记录必须为 NULL，转账 / 余额调整必须非空（`transaction_item_balance_delta_invalid`）。                                                                                                                                                      |
| `delete_ledger`                                                                                                             | 在明细与记录之前删除 `transaction_payment`。                                                                                                                                                                                                                                   |

`transaction_payment` 启用 RLS，只有与 `transaction_item_select_active_record` 同形的 SELECT policy；撤销 anon / authenticated / service_role 的全部表权限后只授予 authenticated SELECT，写入只经上述 RPC。`transaction_account_movement` 视图为 `security_invoker = true`，同样只授予 authenticated SELECT。

锁顺序：`ledger（需要时）→ transaction_record → transaction_item / 关联目标 → account`。账户集合为「旧付款账户 ∪ 新付款账户」，按 UUID 一次性 `FOR NO KEY UPDATE`。使用 NO KEY UPDATE 而不是 FOR UPDATE：它与余额 UPDATE 本身的锁等级相同，不会与写明细 / 付款明细时外键检查取得的 `KEY SHARE` 冲突；用 FOR UPDATE 时，两个事务在相反方向切换付款账户会互相等待对方的 KEY SHARE 而死锁（`supabase/tests/database/transaction_payment_account_lock_concurrency.sh` 覆盖）。

## Issue #910：已有交易的账户禁止修改币种

「已有交易」= 账户出现在 `transaction_account_movement` 中（普通记录的付款明细、转账 / 余额调整明细，含初始余额生成的余额调整），不区分记录 `status`，已作废记录也算。

| 函数                                                  | 变更与权限边界                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account_has_transactions(uuid,uuid)`                 | 新增 STABLE SECURITY INVOKER 内部函数，经 `transaction_account_movement` 判定。撤销全部客户端及 service_role 的 EXECUTE，只在 SECURITY DEFINER 上下文中调用，因此不受 RLS 隐藏已作废记录的影响。                                                                                                        |
| `prevent_account_currency_change_with_transactions()` | 新增 SECURITY DEFINER 触发器函数，挂在 `account` 的 `BEFORE UPDATE OF currency`（仅币种实际变化时）。先 `FOR UPDATE` 锁账户行，再判定；已有交易时抛出 `account_currency_locked`（`22023`，`detail` 同名）。覆盖 `update_account_with_holders`、`update_account_with_balance_adjustment` 与直接 UPDATE。 |
| `list_account_ids_with_transactions(uuid)`            | 新增 STABLE SECURITY DEFINER RPC，仅授予 authenticated；非 active 成员得到空结果。供账户编辑表单禁用币种字段，最终以触发器为准。                                                                                                                                                                        |

并发：`FOR UPDATE` 与记账写明细 / 付款明细时外键检查取得的 `KEY SHARE` 冲突，进行中的记账提交后才继续判定；`update_account_with_holders` 原本就在更新前 `FOR UPDATE` 锁账户行，触发器内的加锁不会再等待。先改币种、后记账时，记账的外键检查等币种提交后再写入新币种账户。由 `account_currency_lock_concurrency.sh` 覆盖两种顺序。

## Issue #962：移除普通记录与转账类型转换

编辑页不再支持普通记录与转账互转，删除 `convert_transaction_type_with_special_status`、`convert_transaction_type` 与 `convert_transaction_type_locked_impl`，不保留客户端 RPC 或内部实现。共享付款、权限、余额与关联处理函数继续供新增、编辑和作废使用。

## Issue #1001：向导账户按候选地区的货币创建

`20261106120000_ledger_setup_account_currency.sql` 与 `20261106140000_require_ledger_setup_account_currency.sql` 重新定义 `validate_ledger_setup_completion_payload(jsonb)` 与 `complete_ledger_setup(uuid,jsonb)`，权限边界不变。

| 函数                                              | 变更                                                                                               |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `validate_ledger_setup_completion_payload(jsonb)` | 账户必须带 `currency`（3 位大写货币代码），缺少或不合法时 `ledger_setup_payload_invalid`。         |
| `complete_ledger_setup(uuid,jsonb)`               | 账户按 payload 中的 `currency`（候选所属地区的货币：日本 JPY、中国 CNY）创建，与账本默认货币无关。 |

## Issue #997：创建向导统一显式提交（取代逐步骤写库）

`20261107110000_commit_ledger_setup_atomically.sql` 新增
`commit_ledger_setup(uuid,timestamptz,text,text,text,text,text,integer,jsonb,boolean,jsonb)`。
该函数仅授权 authenticated，撤销 PUBLIC 与 anon 的 EXECUTE。
`p_ledger_id` 由客户端在首次显式保存时生成；同一所有者与同一 ID
重复提交相同内容时幂等，不会再次创建账本。
数据库以 `FOR UPDATE` 锁定账本行，并按客户端上次读取的
`updated_at` 进行乐观并发校验。内容冲突返回
`ledger_setup_conflict`，另一个创建中账本违反唯一索引时返回
`ledger_setup_in_progress_exists`。

用户从第 1～5 步切换仅更改前端内存草稿；退出时
`p_complete=false` 保存完整草稿和当前步骤，未修改草稿内容的请求只更新步骤。
在确认页 `p_complete=true` 时，先在同一事务写入完整草稿，
再调用原有 `complete_ledger_setup` 初始化账户、商家、默认分类等；
中途出错整个调用回滚。账户币种仍依 #1001 按模板候选所属地区确定，
独立于账本默认币种；服务端重新校验基本信息、草稿地区与 64 KiB 大小限制。

旧客户端 RPC
`create_ledger_setup`、`update_ledger_setup_basic_info`、
`save_ledger_setup_draft` 已 DROP（连同其 EXECUTE 授权），
不再作为当前调用入口。上文 #395 的逐步骤 RPC 说明仅保留为迁移历史，
不得作为现行接口规范。外层整个账本的删除仍通过
`abandon_ledger_setup`；向导内的「放弃修改」不调用它。

## Issue #1101：交易读取策略共享有效账本集合

`20261114140000_optimize_transaction_item_view.sql` 新增
`current_user_active_ledger_ids()`，供交易读取的 RLS 策略取得当前用户的有效账本集合。
函数为 `STABLE SECURITY DEFINER`，固定 `search_path = pg_catalog, pg_temp`。
用户身份只取 `auth.uid()`，仅返回该用户以 active 成员身份加入的账本 ID，
且其 `app_user` 状态也必须为 active。撤销 PUBLIC / anon / service_role 的
EXECUTE，仅授予 authenticated。

以下四条 SELECT 策略改用不相关子查询
`ledger_id IN (SELECT public.current_user_active_ledger_ids())`，
账本成员判断与原来的 `current_user_is_active_ledger_member(ledger_id)` 语义相同，
可避免逐行调用成员判断函数。

- `transaction_item_refund_link_select_active_member`（`transaction_item_refund_link`）
- `transaction_item_reimbursement_link_select_active_member`（`transaction_item_reimbursement_link`）
- `transaction_record_select_active_member`（`transaction_record`）
- `transaction_item_select_active_record`（`transaction_item`）

记录和明细原有的有效记录条件继续生效，其他使用旧函数的策略保持原样。

`transaction_item_with_refund` 保留 `security_invoker = true`，
改用按明细关联的 `LATERAL` 子查询，只计算当前明细及其所关联原支出涉及的退款和报销抵消。

## #945 从旧记录发起核销

`public.load_transaction_offset_entry(uuid, uuid, text)`：仅授予 `authenticated` 执行权限，固定 `search_path = pg_catalog, pg_temp`。函数先校验当前用户和账本成员均为 active、具有记账角色，且账本的 `transaction_item_special_status_enabled` 为 true，再验证来源属于当前账本、active、普通支出；开关关闭时直接返回 null（由新增页按普通记账处理），报销入口额外要求待报销明细。2026-11-17 新增 `20261117010000_gate_offset_entry_by_special_status.sql` 重新定义同签名函数，仅补充开关校验，沿用原有 `stable security definer`、`search_path`、`authenticated` EXECUTE 权限与账本隔离规则。历史关联的原记录、收入记录、商家及账户均限定账本，排除已删除记录和已归档推荐商家、账户；若原商家或原付款账户已归档且没有有效推荐，则对应预填项留空，要求用户手选，候选仍保留来源账户币种。按关联次数、最近核销时间、商家 ID 固定排序。没有合法来源返回 null；数据库错误由 Repository 安全转换。

内部查询 `transaction_offset_merchant_history(uuid, text, uuid)` 为可内联的 `SECURITY INVOKER` SQL 表函数，仅函数所有者可执行。入口先按原商家过滤并聚合，只有原商家没有报销历史时才统计账本内的报销关联；不读取整个账本的交易记录。来源商家先用已有商家和明细索引定位目标，再通过相关子查询逐目标使用核销目标索引；账本回退只枚举有关联的目标，不读取全账本记录。

## Issue #1112：候选按月过滤及部分结清分组

`20261117030000_candidate_month_partial.sql` 重建
`load_filtered_transaction_page(uuid,text,text,uuid,text,text[],boolean,integer,integer,uuid,text,date)`。
末尾新增可空的 `p_month date`：只在 candidates 模式按 Asia/Tokyo
自然月过滤原支出明细（含搜索、已结清分页与统计）；`NULL` 表示全部月份。
`history_merchants` 继续遍历全部有效历史，不受月份影响；
商家历史仅在传入 `p_history_merchant_id` 时启用。
候选未结清首页同时返回 `historyMerchantNames`，只列出当前月份（或搜索范围）
常退／常报销组中实际有候选的去重商家名；与不受月份影响的
`historyMerchantIds` 区分，用于未加载该组明细时显示分组标题提示。
未结清分组笔数新增 `partial`（剩余金额大于零且小于原金额），
普通的 history / sameMerchant / other 不重复计入部分结清。
退款排序优先同商家再历史商家，报销优先历史商家，
部分结清均位于普通未结清之后；records 模式维持原语义。

本函数仍为 `STABLE SECURITY INVOKER`，固定
`search_path = pg_catalog, pg_temp`，由原有 active 账本成员检查及表 RLS
双重约束。新签名撤销 PUBLIC / anon / service_role 执行权限，
仅向 authenticated 授权；原签名先 DROP，避免留下旧重载。

## Issue #1120：交易照片与删除队列

迁移 `20261118100000_create_transaction_attachments.sql` 建立私有 bucket
`transaction-attachments`、`transaction_attachment` 与队列表
`transaction_attachment_storage_deletion`。附件 SELECT 只允许
`current_user_active_ledger_ids()` 内的账本；Storage SELECT 同理，且客户端没有
Storage INSERT / UPDATE / DELETE 策略，写操作只能由服务端签名上传或批量删除。

新增的 SECURITY DEFINER 函数全部固定 `search_path = pg_catalog, pg_temp`，
不允许未经认证调用：

- `request_transaction_attachment_upload(uuid,integer,integer,integer)`：
  通过 `auth.uid()` 和 `current_user_can_write_ledger` 检查权限，建立待上传元数据；
  仅对 authenticated 授予 EXECUTE。
- `confirm_transaction_attachment_upload(uuid,uuid)`：仅本人上传、同账本、
  未认领且待确认的照片可以改为 uploaded。双文件存在性由服务端 Storage Repository
  先检查；仅授予 authenticated。
- `delete_transaction_attachment_draft(uuid,uuid)`：只允许本人移除未认领照片，
  交由触发器记录待删文件；仅授予 authenticated。
- `sync_transaction_attachments(uuid,uuid,uuid[])`：创建 / 编辑事务内部执行，
  校验记录修改权限、所属账本、创建者、状态、重复和五张上限，在同一事务中
  完成认领、排序及解除，撤销 PUBLIC / anon / authenticated / service_role 的直接执行权限。
- `enqueue_transaction_attachment_deletion()`：附件 DELETE 触发器，在账本
  CASCADE 删除时也保留路径到独立的待删队列；不授予客户端直接执行。
- `create_transaction(...,uuid[])`、`update_transaction(...,uuid[])`
  和 `update_linked_transaction_edit(...,uuid[])`：调用原有的业务 RPC，再原子同步附件；
  新签名仅授予 authenticated。未传附件更新参数时继续保留照片，传空数组则移除全部。

Storage 物理文件不能通过 SQL 删除，必须由具有服务端权限的 Storage API 清理队列。

## Issue #1125：商家资料、分类、别名与显示名统一保存

`20261119000000_update_merchant_with_aliases.sql` 替换原签名
`update_merchant_with_tags(uuid,uuid,text,text,text,text,uuid[])`，新增
`p_added_aliases text[]`、`p_archived_alias_ids uuid[]`、`p_preferred_alias text`。
新签名为 `SECURITY DEFINER`，固定 `search_path = pg_catalog, pg_temp`；
仅使用 `auth.uid()` 获取当前用户，且通过
`current_user_can_manage_ledger(p_ledger_id)` 校验商家维护权限，并核对商家属于该账本且未归档。
撤销 PUBLIC / anon / service_role 的 EXECUTE，仅向 authenticated 授权。

先以 `FOR UPDATE` 锁住商家行，校验分类有效性、待归档别名归属、
新增别名去空白和不区分大小写的唯一性及目标显示名是否在保存后的有效集合中；
任一步不满足直接报错，不落任何数据。资料、分类关联、别名归档/新增及显示名切换
都在同一 SQL 事务中执行；先清除原首选标记再设置新的首选标记，保持
`merchant_alias_single_preferred_idx` 与 `merchant_alias_active_alias_unique` 约束。
选择正式名时传 `NULL`，可选择此次新加的别名。旧的独立快捷切换函数
`set_merchant_preferred_alias(uuid,uuid,uuid)` 已在 Issue #1298
（`20261223000000_drop_merchant_preferred_alias_quick_switch.sql`）随商家列表改版删除。

## Issue #247：跨币种转账两侧金额

`20261120010000_cross_currency_transfer.sql` 重新定义
`create_transfer_transaction(uuid,timestamptz,numeric,uuid,uuid,text,numeric)`
和 `update_transfer_transaction(uuid,uuid,timestamptz,numeric,uuid,uuid,text,numeric)`，
末尾新增 `p_to_amount numeric default null`。旧签名 DROP，不留下 PostgREST 重载；
这两个函数仍为 `SECURITY DEFINER`，固定 `search_path = pg_catalog, pg_temp`，
只从 `auth.uid()` 取身份，检查当前用户可写账本，按账户 ID 顺序加锁且验证归属和归档状态。
撤销 PUBLIC / anon / service_role 执行权限，仅授予 authenticated。

同币种时 `p_to_amount IS NULL` 自动取 `p_amount`，若两者不等则拒绝；
不同币种时两边金额均须大于零、最多两位小数且小于一万亿；
币种精度由前端计算器与导入解析校验，不在数据库中复制币种列表。
新增 `is_valid_transfer_amount(numeric)`（`IMMUTABLE SECURITY INVOKER`）与
`transfer_items_consistent(uuid,uuid)`（`STABLE SECURITY INVOKER`），
都不授予客户端直接执行权限；后者统一供编辑、作废校验两条明细一正一负、
各自金额与余额变化量一致，同币种额外要求相同金额，跨币种不要求变化量求和为零。
编辑时分别逆转旧转出、旧到账金额；作废依两个旧明细的 `balance_delta` 回滚。
金额搜索的 `load_filtered_transaction_page` 保持 `SECURITY INVOKER` 及原有
账本成员权限检查，records 模式从原先匹配转出金额改为任一明细金额匹配。

## Issue #1147：退款报销跨币种核销

`20261122010000_cross_currency_refund_reimbursement.sql` 使用收入记录东京本地日期的汇率，把退款／报销折成原支出币种，按既有顺序抵扣，再折回收入币种计算倒赚。

新建 `transaction_currency_decimal_places(text)` 为 IMMUTABLE 货币小数位函数；
`transaction_link_allocations(uuid,uuid)` 为 STABLE SECURITY INVOKER 函数。为允许 PostgreSQL 内联优化，不设置函数级 `search_path`，函数体内的数据库对象均使用完整 `public.` schema 限定名。
`transaction_link_allocations_for_targets(uuid,uuid[])` 同为 STABLE SECURITY INVOKER 函数，保留固定 `search_path = pg_catalog, pg_temp`。两者均受原有交易 RLS 约束，撤销 PUBLIC / anon 权限，仅授予 authenticated / service_role 执行。

`load_filtered_transaction_page` 去掉 `p_currency`，新签名为 `(uuid,text,text,uuid,text[],boolean,integer,integer,uuid,text,date)`。先 DROP 旧签名，保持 STABLE SECURITY INVOKER、固定 search_path、仅授权 authenticated，不改变成员与 RLS 访问边界。

原有 `validate_transaction_record_payments()` 为 SECURITY DEFINER，保持 20261109090000 的多账户收支方向和支付总额规则及 `payment_currency_mismatch`（付款账户彼此必须同币种），只将退款／报销关联币种一致检查换为缺失汇率检查。原函数签名、search_path 和 EXECUTE 权限不变。关联写入、编辑的缺失汇率错误统一为 `link_exchange_rate_missing`。

## Issue #1134：转账手续费与系统支出分类

- `create_transfer_transaction` / `update_transfer_transaction`：原 SECURITY DEFINER 写入函数新增尾参 `p_fee_amount numeric DEFAULT NULL`，移除七／八参数旧函数签名后仅授予 `authenticated` EXECUTE。null 表示无手续费（编辑时删除）。
- `get_or_create_transfer_fee_category(ledger_id, user_id)`：内部 SECURITY DEFINER 取或建立本账本唯一 `category.system_key = 'transfer_fee'`、`type='expense'`、`parent_id IS NULL` 的「🏧 手续费」分类。固定 `search_path = pg_catalog, pg_temp`；不授予 PUBLIC、anon、authenticated、service_role EXECUTE；仅供已完成 `auth.uid()` 与写入权限检查的转账 RPC 调用，不以客户端提供的 user_id 作鉴权。
- `initialize_ledger_system_categories`：账本初始化时追加上述系统支出分类，仍保留原系统收入分类；`guard_system_category` 继续拦截系统分类变更、删除和新增子分类。
- `transfer_items_consistent`：内部稳定完整性检查要求两条无分类转账明细加最多一条转出账户的手续费明细。未扩大公共 EXECUTE 权限。
- `transaction_record_ledger_rate`：security_invoker 视图的转账记录币种与汇率取转出账户／交易东京日期，仅供手续费支出换算；`load_transaction_group_summaries_with_special_status` 保持原有 SECURITY DEFINER 的有效账本成员检查，汇总时包含手续费而不计转账本金。

## Issue #1206：退款 / 报销手动结清

`apply_manual_settlement_to_expense(uuid,uuid,boolean,uuid)` 为内部 SECURITY INVOKER，
由已验证写入权限的创建、关联编辑 RPC 调用，不向客户端授权。
关联编辑在完成金额、付款和日期更新后原子更新结清标记（退款 / 报销收入明细作用于其原支出，
本记录的支出明细作用于自身；没有正向抵消时拒绝开启），不改变抵扣或倒赚金额。

`load_transaction_offset_entry(uuid,uuid,text)` 保留既有 SECURITY DEFINER、固定 search_path、
权限及账本隔离规则，仅改用统一结清视图，候选返回手动结清标记、结清状态和实际剩余金额。
`validate_transaction_item_manually_settled()` 为 SECURITY DEFINER 触发器，固定
`search_path = pg_catalog, pg_temp`，只允许支出明细设置结清标记；
不向 PUBLIC / anon / authenticated / service_role 授权。
`transaction_item_with_refund_and_manual_settlement` 为 security_invoker 视图，沿用现有 RLS。

## Issue #1237：合并两个已有商家

`20261220020000_merge_merchants.sql` 新增 `merge_merchants(uuid,uuid,uuid,text)`：
`SECURITY DEFINER`，固定 `search_path = pg_catalog, pg_temp`，只用 `auth.uid()` 取身份，
以 `current_user_can_manage_ledger(p_ledger_id)` 校验商家维护权限；两边商家必须属于该账本且未归档，
按 id 顺序 `FOR UPDATE` 锁住两行，避免相反方向的并发合并互相等待。合并后名称只能是两边正式名之一，
备注合起来超过 1000 字时拒绝；任一检查失败都不落任何数据。

同一事务内：被合并商家的有效记录改到目标商家（管理员本就可修改账本内全部有效记录，经原有记录权限触发器）；
被合并商家及其别名归档；目标商家改名并接上备注；没选中的名称与被合并商家的别名存为目标商家别名
（与有效别名只差大小写的跳过，与新名称相同的旧别名归档）。已删除的记录保留原商家，与归档商家一致。
撤销 PUBLIC / anon / service_role 的 EXECUTE，仅授予 authenticated。

`list_merchant_record_counts(uuid)` 为 STABLE SECURITY INVOKER，固定 search_path，
受 `transaction_record` 原有 RLS 约束；撤销 PUBLIC / anon / service_role，仅授予 authenticated。
