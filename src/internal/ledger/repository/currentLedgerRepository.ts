import type { QueryData } from "@supabase/supabase-js";

import type {
  CurrentLedger,
  CurrentLedgerContext,
  CurrentLedgerRole,
} from "internal/ledger/entity/currentLedger";
import { ledgerSetupStatuses } from "internal/ledger/entity/ledgerSetup";
import {
  currentLedgerErrorCodes,
  currentLedgerLoadErrorMessages,
  currentLedgerWriteErrorMessages,
  type CurrentLedgerErrorCode,
} from "internal/ledger/errors/currentLedger";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import {
  resolvePickerColumns,
  resolveTransactionColorScheme,
  resolveUserThemeKey,
  type TransactionColorScheme,
  type UserThemeKey,
} from "internal/user";

export type UpdateCurrentLedgerInput = {
  ledgerId: string;
  userId: string;
};

export type UpdateCurrentLedgerResult =
  | { ok: true }
  | { ok: false; code: CurrentLedgerErrorCode };

export interface CurrentLedgerContextRepository {
  getContext(userId: string, email: string): Promise<CurrentLedgerContext>;
}

export interface CurrentLedgerRepository {
  findAccessibleLedger(
    ledgerId: string,
    userId: string,
  ): Promise<CurrentLedger | null>;
  isActiveMember(ledgerId: string, userId: string): Promise<boolean>;
  isLedgerActive(ledgerId: string): Promise<boolean>;
  updateCurrentLedger(
    input: UpdateCurrentLedgerInput,
  ): Promise<UpdateCurrentLedgerResult>;
}

export function createSupabaseCurrentLedgerRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): CurrentLedgerRepository & CurrentLedgerContextRepository {
  return {
    async getContext(userId, email) {
      const appUserQuery = supabase
        .from("app_user")
        .select(
          "current_ledger_id, transaction_color_scheme, theme_key, merchant_picker_columns, category_picker_columns, account_picker_columns",
        )
        .eq("id", userId);
      type AppUserRows = QueryData<typeof appUserQuery>;

      const memberQuery = supabase
        .from("ledger_member")
        .select(
          "ledger_id, role, ledger!inner(id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled)",
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .eq("ledger.is_archived", false)
        .eq("ledger.setup_status", ledgerSetupStatuses.completed)
        .order("joined_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true })
        .order("ledger_id", { ascending: true });
      // 未生成数据库类型的客户端无法推断多对一嵌入关系的对象形状。
      type LedgerMemberRows = {
        role: string | null;
        ledger: {
          id: string;
          name: string;
          base_currency: string;
          transaction_item_special_status_enabled: boolean;
          multi_account_payment_enabled: boolean;
        } | null;
      }[];

      const [
        { data: appUserData, error: appUserError },
        { data: memberData, error: memberError },
      ] = await Promise.all([appUserQuery, memberQuery]);

      if (appUserError) {
        logger.error("[ledger] failed to read current app user", {
          message: appUserError.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_app_user_lookup_failed",
          currentLedgerLoadErrorMessages.ledgerLoadFailed,
        );
      }

      const appUserRows: AppUserRows = appUserData ?? [];
      const preferenceRow = appUserRows[0];
      const pickerPreferences = {
        ...(preferenceRow?.merchant_picker_columns !== undefined
          ? {
              merchantPickerColumns: resolvePickerColumns(
                preferenceRow.merchant_picker_columns,
              ),
            }
          : {}),
        ...(preferenceRow?.category_picker_columns !== undefined
          ? {
              categoryPickerColumns: resolvePickerColumns(
                preferenceRow.category_picker_columns,
              ),
            }
          : {}),
        ...(preferenceRow?.account_picker_columns !== undefined
          ? {
              accountPickerColumns: resolvePickerColumns(
                preferenceRow.account_picker_columns,
              ),
            }
          : {}),
      };
      const storedCurrentLedgerId = appUserRows.find(
        (row) => typeof row.current_ledger_id === "string",
      )?.current_ledger_id;
      const storedTransactionColorScheme = appUserRows.find(
        (row) => typeof row.transaction_color_scheme === "string",
      )?.transaction_color_scheme;
      let transactionColorScheme: TransactionColorScheme | undefined;

      if (storedTransactionColorScheme !== undefined) {
        const resolved = resolveTransactionColorScheme(
          storedTransactionColorScheme,
        );
        transactionColorScheme = resolved.value;

        if (resolved.isFallback) {
          // 收支配色只是附带偏好，脏值不应阻断账本核心上下文。
          logger.warn(
            "[ledger] invalid transaction color scheme in current user context",
            { userId },
          );
        }
      }

      const storedThemeKey = appUserRows.find(
        (row) => typeof row.theme_key === "string",
      )?.theme_key;
      let themeKey: UserThemeKey | undefined;

      if (storedThemeKey !== undefined) {
        const resolved = resolveUserThemeKey(storedThemeKey);
        themeKey = resolved.value;

        if (resolved.isFallback) {
          // 主题只是附带偏好，脏值不应阻断账本核心上下文。
          logger.warn("[ledger] invalid theme key in current user context", {
            userId,
          });
        }
      }

      if (memberError) {
        logger.error("[ledger] failed to read current ledger members", {
          message: memberError.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_member_lookup_failed",
          currentLedgerLoadErrorMessages.memberLoadFailed,
        );
      }

      const memberRows = (memberData ?? []) as unknown as LedgerMemberRows;
      const ledgers: CurrentLedger[] = memberRows.flatMap(({ ledger, role }) =>
        ledger
          ? [
              {
                id: ledger.id,
                name: ledger.name,
                baseCurrency: ledger.base_currency,
                currentUserId: userId,
                currentUserRole: toCurrentLedgerRole(role),
                transactionItemSpecialStatusEnabled:
                  ledger.transaction_item_special_status_enabled,
                multiAccountPaymentEnabled:
                  ledger.multi_account_payment_enabled,
              },
            ]
          : [],
      );
      const currentLedger = storedCurrentLedgerId
        ? (ledgers.find((ledger) => ledger.id === storedCurrentLedgerId) ??
          null)
        : null;

      return {
        userId,
        email,
        ledgers,
        currentLedger: currentLedger ?? ledgers[0] ?? null,
        ...(transactionColorScheme ? { transactionColorScheme } : {}),
        ...(themeKey ? { themeKey } : {}),
        ...pickerPreferences,
      };
    },

    async findAccessibleLedger(ledgerId, userId) {
      const { data: member, error: memberError } = await supabase
        .from("ledger_member")
        .select("role")
        .eq("ledger_id", ledgerId)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (memberError) {
        logger.error("[ledger] failed to read accessible ledger member", {
          ledgerId,
          message: memberError.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_member_lookup_failed",
          currentLedgerLoadErrorMessages.memberLoadFailed,
        );
      }
      if (!member) return null;

      const { data: ledger, error: ledgerError } = await supabase
        .from("ledger")
        .select(
          "id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled",
        )
        .eq("id", ledgerId)
        .eq("is_archived", false)
        .eq("setup_status", ledgerSetupStatuses.completed)
        .maybeSingle();

      if (ledgerError) {
        logger.error("[ledger] failed to read accessible ledger", {
          ledgerId,
          message: ledgerError.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_lookup_failed",
          currentLedgerLoadErrorMessages.ledgerLoadFailed,
        );
      }
      if (!ledger) return null;

      return {
        baseCurrency: ledger.base_currency,
        currentUserId: userId,
        currentUserRole: toCurrentLedgerRole(member.role),
        id: ledger.id,
        name: ledger.name,
        transactionItemSpecialStatusEnabled:
          ledger.transaction_item_special_status_enabled,
        multiAccountPaymentEnabled: ledger.multi_account_payment_enabled,
      };
    },

    async isActiveMember(ledgerId, userId) {
      const { data, error } = await supabase
        .from("ledger_member")
        .select("ledger_id")
        .eq("ledger_id", ledgerId)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (error) {
        logger.error("[ledger] failed to check active member status", {
          ledgerId,
          message: error.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_member_lookup_failed",
          currentLedgerLoadErrorMessages.memberLoadFailed,
        );
      }

      return Boolean(data);
    },

    async isLedgerActive(ledgerId) {
      const { data, error } = await supabase
        .from("ledger")
        .select("id")
        .eq("id", ledgerId)
        .eq("is_archived", false)
        .eq("setup_status", ledgerSetupStatuses.completed)
        .maybeSingle();

      if (error) {
        logger.error("[ledger] failed to check ledger active status", {
          ledgerId,
          message: error.message,
        });
        throw toRepositoryError(
          "current_ledger_lookup_failed",
          currentLedgerLoadErrorMessages.ledgerLoadFailed,
        );
      }

      return Boolean(data);
    },

    async updateCurrentLedger({ ledgerId, userId }) {
      const { error, count } = await supabase
        .from("app_user")
        .update(
          { current_ledger_id: ledgerId, updated_by: userId },
          { count: "exact" },
        )
        .eq("id", userId)
        .eq("status", "active");

      if (error) {
        logger.error("[ledger] failed to update current ledger", {
          ledgerId,
          message: error.message,
          userId,
        });
        throw toRepositoryError(
          "current_ledger_update_failed",
          currentLedgerWriteErrorMessages.updateFailed,
        );
      }

      if (count !== 1) {
        return { code: currentLedgerErrorCodes.updateFailed, ok: false };
      }

      return { ok: true };
    },
  };
}

const fallbackCurrentLedgerRole: CurrentLedgerRole = "member";

function toCurrentLedgerRole(role: string | null): CurrentLedgerRole {
  if (
    role === "owner" ||
    role === "admin" ||
    role === "member" ||
    role === "viewer"
  ) {
    return role;
  }

  return fallbackCurrentLedgerRole;
}
