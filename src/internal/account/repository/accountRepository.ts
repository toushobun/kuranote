import type { AccountWebsiteDbFields } from "internal/db-types";
import type { CurrentLedgerRole } from "internal/ledger";
import type { AccountType } from "internal/account/entity/accountType";
import type { AccountHolderRole } from "internal/account/entity/accountHolderRole";
import type { AccountSummary } from "internal/account/entity/accountSummary";
import type { Logger } from "internal/shared/logging/logger";
import {
  AuthenticationError,
  AuthorizationError,
  ValidationError,
  ConflictError,
  NotFoundError,
} from "internal/shared/errors/appError";
import {
  accountErrorMessages,
  accountLoadErrorMessages,
  accountErrorCodes,
} from "internal/account/errors";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import { toConcurrentModificationError } from "internal/shared/supabase/rpcError";
import { loadAccountLedgerRates } from "./accountLedgerRateRepository";

export type AccountData = AccountWebsiteDbFields & {
  card_last_digits: string[];
  created_at: string;
  currency: string;
  current_balance: number | string;
  id: string;
  initial_balance: number | string;
  is_archived: boolean;
  /** 停用的账户记账时不显示（#1597）。 */
  is_disabled: boolean;
  name: string;
  sort_order: number;
  type: AccountType;
};

type AccountHolderRow = {
  account_id: string;
  id: string;
  placeholder_id: string | null;
  role: AccountHolderRole;
  share_ratio: number | string | null;
  user_id: string | null;
};

type AppUserRow = {
  display_name: string;
  email: string | null;
  id: string;
  status: string;
};

type LedgerMemberRow = {
  created_at: string;
  joined_at: string | null;
  role: unknown;
  user_id: string;
};

type LedgerMemberDisplaySettingRow = {
  display_color: string;
  display_name: string | null;
  user_id: string;
};

/**
 * 持有人身份互斥：真实成员行只有 user_id，占位行只有 placeholder_id。
 * 无持有人表示不存在 account_holder 行，不会出现双空。
 */
export type AccountHolderIdentity =
  | { placeholder_id: null; user_id: string }
  | { placeholder_id: string; user_id: null };

export type AccountHolderData = AccountHolderIdentity & {
  account_id: string;
  id: string;
  role: AccountHolderRole;
  share_ratio: number | string | null;
};

export type AccountUser = {
  display_name: string;
  email: string | null;
  id: string;
  status: string;
};

export type AccountMemberDisplaySetting = {
  display_color: string;
  display_name: string | null;
  user_id: string;
};

export type AccountLedgerSummary = {
  baseCurrency: string;
  id: string;
};

export type AccountLedgerMember = {
  created_at: string;
  joined_at: string | null;
  role: CurrentLedgerRole;
  user_id: string;
};

export type ActiveAccountWebsite = {
  icon_url: string | null;
  website_url: string | null;
};

type AccountWebsiteInput = {
  websiteUrl?: string;
  iconUrl?: string | null;
  /** 卡号后四位；编辑时省略表示不改。 */
  cardLastDigits?: string[];
};

export type CreateAccountInput = AccountWebsiteInput & {
  currency: string;
  /** 与 holderUserIds 互斥；两者都为空表示无持有人。 */
  holderPlaceholderId: string | null;
  holderUserIds: string[];
  initialBalance: number;
  ledgerId: string;
  name: string;
  type: AccountType;
};

export type UpdateAccountInput = AccountWebsiteInput & {
  /** 停用 / 重新启用；省略表示不改。 */
  isDisabled?: boolean;
  targetBalance?: number;
  balanceAdjustmentNote?: string | null;
  accountId: string;
  currency: string;
  /** 与 holderUserIds 互斥；两者都为空表示改为无持有人（会删除原占位持有行）。 */
  holderPlaceholderId: string | null;
  holderUserIds: string[];
  ledgerId: string;
  name: string;
  type: AccountType;
};

export type ArchiveAccountInput = {
  accountId: string;
  archivedAt: string;
  ledgerId: string;
  userId: string;
};

export interface AccountRepository {
  archive(input: ArchiveAccountInput): Promise<boolean>;
  create(input: CreateAccountInput): Promise<string | null>;
  findSummariesByIds(
    ledgerId: string,
    accountIds: string[],
  ): Promise<(AccountSummary & { type: AccountType })[]>;
  findActiveLedger(ledgerId: string): Promise<AccountLedgerSummary | null>;
  /** 未删除的账户及其当前网址 / 图标；不存在或已删除时为 null。 */
  findActiveAccount(
    ledgerId: string,
    accountId: string,
  ): Promise<ActiveAccountWebsite | null>;
  listAccounts(
    ledgerId: string,
    includeArchived?: boolean,
  ): Promise<AccountData[]>;
  /** 所有账户视图按最新日汇率读取。 */
  listLedgerRates(
    ledgerId: string,
  ): Promise<Map<string, number | string | null>>;
  /** 出现在任何交易数据中（含已作废记录、初始余额）的账户 ID。 */
  listAccountIdsWithTransactions(ledgerId: string): Promise<string[]>;
  listActiveMembers(ledgerId: string): Promise<AccountLedgerMember[]>;
  listDisplaySettings(ledgerId: string): Promise<AccountMemberDisplaySetting[]>;
  listHolders(
    ledgerId: string,
    accountIds: string[],
  ): Promise<AccountHolderData[]>;
  listUsers(userIds: string[]): Promise<AccountUser[]>;
  update(input: UpdateAccountInput): Promise<boolean>;
}

const rpcErrorByDetails = {
  [accountErrorCodes.authRequired]: AuthenticationError,
  [accountErrorCodes.currencyLocked]: ValidationError,
  [accountErrorCodes.holderChanged]: ConflictError,
  [accountErrorCodes.holderIdentityInvalid]: ValidationError,
  [accountErrorCodes.permissionDenied]: AuthorizationError,
  [accountErrorCodes.placeholderAlreadyClaimed]: ConflictError,
  [accountErrorCodes.placeholderNotFound]: NotFoundError,
  [accountErrorCodes.placeholderUnavailable]: ConflictError,
} as const;

/**
 * 只按 RPC / 触发器的 `details` 精确识别业务错误：持有人相关错误、
 * 已有交易时修改币种，以及占位锁函数抛出的 auth_required / permission_denied。
 */
function findRpcDetailError(error: { details?: string | null }) {
  const code = error.details?.trim();
  if (!code || !Object.hasOwn(rpcErrorByDetails, code)) return null;
  const detailCode = code as keyof typeof rpcErrorByDetails;
  const ErrorClass = rpcErrorByDetails[detailCode];
  return new ErrorClass(detailCode, accountErrorMessages[detailCode]);
}

function toHolderIdentity(
  row: Pick<AccountHolderRow, "placeholder_id" | "user_id">,
): AccountHolderIdentity | null {
  if (typeof row.user_id === "string" && row.placeholder_id === null) {
    return { placeholder_id: null, user_id: row.user_id };
  }
  if (typeof row.placeholder_id === "string" && row.user_id === null) {
    return { placeholder_id: row.placeholder_id, user_id: null };
  }
  return null;
}

function toCurrentLedgerRole(value: unknown): CurrentLedgerRole {
  if (
    value === "owner" ||
    value === "admin" ||
    value === "member" ||
    value === "viewer"
  ) {
    return value;
  }

  throw toRepositoryError(
    "account_member_role_invalid",
    accountLoadErrorMessages.memberRoleInvalid,
  );
}

export function createSupabaseAccountRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): AccountRepository {
  function logError(
    operation: string,
    error: { code?: string | null; message?: string | null },
    details: Record<string, unknown>,
  ) {
    logger.error(`[account] ${operation}`, {
      code: error.code,
      ...details,
    });
  }

  return {
    async archive({ accountId, archivedAt, ledgerId, userId }) {
      const { count, error } = await supabase
        .from("account")
        .update(
          {
            archived_at: archivedAt,
            archived_by: userId,
            is_archived: true,
            updated_by: userId,
          },
          { count: "exact" },
        )
        .eq("id", accountId)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false);

      if (error) {
        logError("failed to archive account", error, { accountId, ledgerId });
        throw toRepositoryError(
          "account_archive_failed",
          accountErrorMessages[accountErrorCodes.archiveFailed],
        );
      }

      return count === 1;
    },

    async create(input) {
      const { data, error } = await supabase.rpc(
        "create_account_with_holders",
        {
          p_currency: input.currency,
          p_website_url: input.websiteUrl,
          p_icon_url: input.iconUrl,
          p_card_last_digits: input.cardLastDigits ?? [],
          p_holder_user_ids: input.holderUserIds,
          p_initial_balance: input.initialBalance,
          p_ledger_id: input.ledgerId,
          p_name: input.name,
          p_placeholder_id: input.holderPlaceholderId,
          p_type: input.type,
        },
      );

      if (error) {
        logError("failed to create account", error, {
          ledgerId: input.ledgerId,
        });
        const detailError = findRpcDetailError(error);
        if (detailError) throw detailError;
        const conflict = toConcurrentModificationError(
          error,
          logger,
          "create_account_with_holders",
        );
        if (conflict) throw conflict;
        if (error.code === "23505") {
          throw new ConflictError(
            accountErrorCodes.nameDuplicate,
            accountErrorMessages[accountErrorCodes.nameDuplicate],
          );
        }
        throw toRepositoryError(
          "account_create_failed",
          accountErrorMessages[accountErrorCodes.createFailed],
        );
      }

      if (typeof data !== "string") {
        throw toRepositoryError(
          "account_create_result_invalid",
          accountErrorMessages[accountErrorCodes.createFailed],
        );
      }
      return data;
    },

    async findSummariesByIds(ledgerId, accountIds) {
      const uniqueAccountIds = [...new Set(accountIds)];
      if (uniqueAccountIds.length === 0) return [];
      const { data, error } = await supabase
        .from("account")
        .select("id, name, currency, type, icon_url")
        .eq("ledger_id", ledgerId)
        .in("id", uniqueAccountIds);
      if (error) {
        logError("failed to load account summaries", error, { ledgerId });
        throw toRepositoryError(
          "account_summaries_load_failed",
          accountLoadErrorMessages.summariesLoadFailed,
        );
      }
      return (
        (data ?? []) as Pick<
          AccountData,
          "currency" | "id" | "name" | "type" | "icon_url"
        >[]
      ).map((row) => ({
        currency: row.currency,
        id: row.id,
        icon_url: row.icon_url,
        name: row.name,
        type: row.type,
      }));
    },

    async findActiveLedger(ledgerId) {
      const { data, error } = await supabase
        .from("ledger")
        .select("id, base_currency")
        .eq("id", ledgerId)
        .eq("is_archived", false)
        .maybeSingle();

      if (error) {
        logError("failed to load ledger", error, { ledgerId });
        throw toRepositoryError(
          "account_ledger_load_failed",
          accountLoadErrorMessages.ledgerLoadFailed,
        );
      }

      return data
        ? {
            baseCurrency: data.base_currency,
            id: data.id,
          }
        : null;
    },

    async findActiveAccount(ledgerId, accountId) {
      const { data, error } = await supabase
        .from("account")
        .select("website_url, icon_url")
        .eq("id", accountId)
        .eq("ledger_id", ledgerId)
        .eq("is_archived", false)
        .maybeSingle();

      if (error) {
        logError("failed to check account", error, { accountId, ledgerId });
        throw toRepositoryError(
          "account_lookup_failed",
          accountLoadErrorMessages.lookupFailed,
        );
      }

      return data
        ? { icon_url: data.icon_url, website_url: data.website_url }
        : null;
    },

    async listAccounts(ledgerId, includeArchived = false) {
      let query = supabase
        .from("account")
        .select(
          "id, name, type, currency, initial_balance, current_balance, sort_order, created_at, is_archived, is_disabled, website_url, icon_url, card_last_digits",
        )
        .eq("ledger_id", ledgerId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (!includeArchived) query = query.eq("is_archived", false);
      const { data, error } = await query;

      if (error) {
        logError("failed to load accounts", error, { ledgerId });
        throw toRepositoryError(
          "accounts_load_failed",
          accountLoadErrorMessages.listLoadFailed,
        );
      }

      return ((data ?? []) as AccountData[]).map((row) => ({
        card_last_digits: row.card_last_digits,
        created_at: row.created_at,
        currency: row.currency,
        current_balance: row.current_balance,
        id: row.id,
        initial_balance: row.initial_balance,
        is_archived: row.is_archived,
        is_disabled: row.is_disabled,
        icon_url: row.icon_url,
        website_url: row.website_url,
        name: row.name,
        sort_order: row.sort_order,
        type: row.type,
      }));
    },

    async listLedgerRates(ledgerId) {
      return loadAccountLedgerRates(supabase, logger, ledgerId);
    },

    async listAccountIdsWithTransactions(ledgerId) {
      const { data, error } = await supabase.rpc(
        "list_account_ids_with_transactions",
        { p_ledger_id: ledgerId },
      );

      if (error) {
        logError("failed to load account transaction usage", error, {
          ledgerId,
        });
        throw toRepositoryError(
          "account_transaction_usage_load_failed",
          accountLoadErrorMessages.transactionUsageLoadFailed,
        );
      }

      return ((data ?? []) as { account_id: string }[]).map(
        (row) => row.account_id,
      );
    },

    async listActiveMembers(ledgerId) {
      const { data, error } = await supabase
        .from("ledger_member")
        .select("user_id, role, joined_at, created_at")
        .eq("ledger_id", ledgerId)
        .eq("status", "active")
        .order("joined_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true })
        .order("user_id", { ascending: true });

      if (error) {
        logError("failed to load active ledger members", error, { ledgerId });
        throw toRepositoryError(
          "account_members_load_failed",
          accountLoadErrorMessages.membersLoadFailed,
        );
      }

      return ((data ?? []) as LedgerMemberRow[]).map((member) => ({
        created_at: member.created_at,
        joined_at: member.joined_at,
        role: toCurrentLedgerRole(member.role),
        user_id: member.user_id,
      }));
    },

    async listDisplaySettings(ledgerId) {
      const { data, error } = await supabase
        .from("ledger_member_display_setting")
        .select("user_id, display_name, display_color")
        .eq("ledger_id", ledgerId);

      if (error) {
        logError("failed to load ledger member display settings", error, {
          ledgerId,
        });
        throw toRepositoryError(
          "account_member_display_settings_load_failed",
          accountLoadErrorMessages.memberDisplaySettingsLoadFailed,
        );
      }

      return ((data ?? []) as LedgerMemberDisplaySettingRow[]).map(
        (setting) => ({
          display_color: setting.display_color,
          display_name: setting.display_name,
          user_id: setting.user_id,
        }),
      );
    },

    async listHolders(ledgerId, accountIds) {
      if (accountIds.length === 0) return [];

      const { data, error } = await supabase
        .from("account_holder")
        .select("id, account_id, user_id, placeholder_id, role, share_ratio")
        .eq("ledger_id", ledgerId)
        .in("account_id", accountIds);

      if (error) {
        logError("failed to load account holders", error, { ledgerId });
        throw toRepositoryError(
          "account_holders_load_failed",
          accountLoadErrorMessages.holdersLoadFailed,
        );
      }

      return ((data ?? []) as AccountHolderRow[]).map((holder) => {
        const identity = toHolderIdentity(holder);
        if (!identity) {
          // 数据库 CHECK 保证身份互斥；读到异常行时整体失败，不把它当成无持有人。
          logger.error("[account] account holder identity invalid", {
            holderId: holder.id,
            ledgerId,
          });
          throw toRepositoryError(
            "account_holder_identity_invalid",
            accountLoadErrorMessages.holdersLoadFailed,
          );
        }
        return {
          ...identity,
          account_id: holder.account_id,
          id: holder.id,
          role: holder.role,
          share_ratio: holder.share_ratio,
        };
      });
    },

    async listUsers(userIds) {
      if (userIds.length === 0) return [];

      const { data, error } = await supabase
        .from("app_user")
        .select("id, display_name, email, status")
        .in("id", userIds);

      if (error) {
        logError("failed to load account holder users", error, {});
        throw toRepositoryError(
          "account_holder_users_load_failed",
          accountLoadErrorMessages.holderUsersLoadFailed,
        );
      }

      return ((data ?? []) as AppUserRow[]).map((user) => ({
        display_name: user.display_name,
        email: user.email,
        id: user.id,
        status: user.status,
      }));
    },

    async update(input) {
      const { data, error } = await supabase.rpc(
        "update_account_with_balance_adjustment",
        {
          p_account_id: input.accountId,
          p_target_balance: input.targetBalance ?? null,
          p_adjustment_note: input.balanceAdjustmentNote ?? null,
          p_currency: input.currency,
          p_website_url: input.websiteUrl,
          p_icon_url: input.iconUrl,
          p_card_last_digits: input.cardLastDigits ?? null,
          p_is_disabled: input.isDisabled ?? null,
          p_holder_user_ids: input.holderUserIds,
          p_ledger_id: input.ledgerId,
          p_name: input.name,
          p_placeholder_id: input.holderPlaceholderId,
          p_type: input.type,
        },
      );

      if (error) {
        logError("failed to update account", error, {
          accountId: input.accountId,
          ledgerId: input.ledgerId,
        });
        const detailError = findRpcDetailError(error);
        if (detailError) throw detailError;
        // account_holder_changed 已由上面的 detail 映射优先处理。
        const conflict = toConcurrentModificationError(
          error,
          logger,
          "update_account_with_balance_adjustment",
        );
        if (conflict) throw conflict;
        if (error.code === "28000")
          throw new AuthenticationError(
            accountErrorCodes.authRequired,
            accountErrorMessages[accountErrorCodes.authRequired],
          );
        if (error.code === "42501")
          throw new AuthorizationError(
            accountErrorCodes.permissionDenied,
            accountErrorMessages[accountErrorCodes.permissionDenied],
          );
        if (
          error.details === accountErrorCodes.balanceInvalid ||
          error.details === accountErrorCodes.adjustmentNoteInvalid
        ) {
          throw new ValidationError(
            error.details,
            accountErrorMessages[error.details],
          );
        }
        if (error.code === "23505") {
          throw new ConflictError(
            accountErrorCodes.nameDuplicate,
            accountErrorMessages[accountErrorCodes.nameDuplicate],
          );
        }
        throw toRepositoryError(
          "account_update_failed",
          accountErrorMessages[accountErrorCodes.updateFailed],
        );
      }

      return data === input.accountId;
    },
  };
}
