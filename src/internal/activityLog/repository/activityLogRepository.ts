import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  ActivityChange,
  ActivityDayCount,
  ActivityEntitySnapshot,
  ActivityEntitySummary,
  ActivityEntityType,
  ActivityFilterType,
  ActivityLogCursor,
  ActivityLogNames,
  ActivityMember,
  ActivityRecordSnapshot,
  ActivityRecordSummary,
  ActivitySettingSnapshot,
  ActivitySettingSummary,
  ActivitySettingType,
  ActivityTarget,
  ActivityUndoResult,
  ActivityUndoStatus,
  LedgerActivity,
} from "internal/activityLog/entity/activityLog";
import { activitySettingTypes } from "internal/activityLog/entity/activityLog";
import {
  activityLogErrorCodes,
  activityLogErrorMessages,
} from "internal/activityLog/errors";
import { serverFallbackTimeZone } from "config/dateTime";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import { isThemeColorKey } from "theme/themeColorTokens";
import { resolveMerchantDisplayName } from "utils/merchants";

export interface ActivityLogRepository {
  loadPage(input: {
    actorUserId: string | null;
    before: ActivityLogCursor | null;
    /** 只读这一天（东京时间，YYYY-MM-DD）。 */
    day: string | null;
    ledgerId: string;
    limit: number;
    targetType: ActivityFilterType | null;
  }): Promise<LedgerActivity[]>;
  /** 每天的操作条数（新的在前）。 */
  loadDayCounts(input: {
    actorUserId: string | null;
    ledgerId: string;
    targetType: ActivityFilterType | null;
  }): Promise<ActivityDayCount[]>;
  listMemberUserIds(ledgerId: string): Promise<string[]>;
  findMembers(
    ledgerId: string,
    userIds: readonly string[],
  ): Promise<ActivityMember[]>;
  findNames(ids: {
    accountIds: readonly string[];
    categoryIds: readonly string[];
    merchantIds: readonly string[];
  }): Promise<ActivityLogNames>;
  undo(activityId: string): Promise<ActivityUndoResult>;
  /** 这些记录里，由定期记账「自动记下」写入的。 */
  findRecurringAutoRecordIds(recordIds: readonly string[]): Promise<string[]>;
  /** 这些操作里经 API 令牌写入的操作 ID。 */
  findApiTokenActivityIds(activityIds: readonly string[]): Promise<string[]>;
}

type ActivityTargetRow = {
  targetId: string;
  change: ActivityChange;
  undoStatus: ActivityUndoStatus;
} & (
  | {
      targetType: "transaction_record";
      summary: {
        before: ActivityRecordSummary | null;
        after: ActivityRecordSummary | null;
      };
      before: ActivityRecordSnapshot | null;
      after: ActivityRecordSnapshot | null;
    }
  | {
      targetType: ActivityEntityType;
      summary: {
        before: ActivityEntitySummary | null;
        after: ActivityEntitySummary | null;
      };
      before: ActivityEntitySnapshot | null;
      after: ActivityEntitySnapshot | null;
    }
  | {
      targetType: ActivitySettingType;
      summary: {
        before: ActivitySettingSummary | null;
        after: ActivitySettingSummary | null;
      };
      before: ActivitySettingSnapshot | null;
      after: ActivitySettingSnapshot | null;
    }
);

type ActivityRow = Omit<
  LedgerActivity,
  "recurringAuto" | "targets" | "viaApiToken"
> & {
  targets: ActivityTargetRow[];
};

/** RPC 返回的 jsonb 数字可能是字符串（numeric），统一转成 number。 */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toSummary(
  summary: ActivityRecordSummary | null,
): ActivityRecordSummary | null {
  return summary ? { ...summary, amount: toNumber(summary.amount) } : null;
}

function toSnapshot(
  snapshot: ActivityRecordSnapshot | null,
): ActivityRecordSnapshot | null {
  if (!snapshot) return null;
  return {
    ...snapshot,
    items: snapshot.items.map((item) => ({
      ...item,
      amount: toNumber(item.amount) ?? 0,
      balanceDelta: toNumber(item.balanceDelta),
    })),
    payments: snapshot.payments.map((payment) => ({
      ...payment,
      amount: toNumber(payment.amount) ?? 0,
    })),
  };
}

function toEntitySnapshot(
  snapshot: ActivityEntitySnapshot | null,
): ActivityEntitySnapshot | null {
  if (!snapshot) return null;
  return snapshot.creditLimit === undefined
    ? snapshot
    : { ...snapshot, creditLimit: toNumber(snapshot.creditLimit) };
}

function toSettingSummary(
  summary: ActivitySettingSummary | null,
): ActivitySettingSummary | null {
  return summary
    ? {
        ...summary,
        failureCount: toNumber(summary.failureCount),
        successCount: toNumber(summary.successCount),
      }
    : null;
}

function isSettingRow(
  target: ActivityTargetRow,
): target is Extract<ActivityTargetRow, { targetType: ActivitySettingType }> {
  return (activitySettingTypes as readonly string[]).includes(
    target.targetType,
  );
}

function toTarget(target: ActivityTargetRow): ActivityTarget {
  const base = {
    change: target.change,
    targetId: target.targetId,
    undoStatus: target.undoStatus,
  };
  if (target.targetType === "transaction_record") {
    return {
      ...base,
      after: toSummary(target.summary.after),
      afterSnapshot: toSnapshot(target.after),
      before: toSummary(target.summary.before),
      beforeSnapshot: toSnapshot(target.before),
      targetType: target.targetType,
    };
  }
  if (isSettingRow(target)) {
    return {
      ...base,
      after: toSettingSummary(target.summary.after),
      afterSnapshot: target.after,
      before: toSettingSummary(target.summary.before),
      beforeSnapshot: target.before,
      targetType: target.targetType,
    };
  }
  return {
    ...base,
    after: target.summary.after,
    afterSnapshot: toEntitySnapshot(target.after),
    before: target.summary.before,
    beforeSnapshot: toEntitySnapshot(target.before),
    targetType: target.targetType,
  };
}

export function toLedgerActivity(row: ActivityRow): LedgerActivity {
  return {
    ...row,
    recurringAuto: false,
    viaApiToken: false,
    targetCount: Number(row.targetCount),
    targets: row.targets.map(toTarget),
  };
}

const undoErrors = {
  [activityLogErrorCodes.notFound]: () =>
    new NotFoundError(
      activityLogErrorCodes.notFound,
      activityLogErrorMessages.notFound,
    ),
  [activityLogErrorCodes.undoForbidden]: () =>
    new AuthorizationError(
      activityLogErrorCodes.undoForbidden,
      activityLogErrorMessages.undoForbidden,
    ),
  [activityLogErrorCodes.undoDone]: () =>
    new ConflictError(
      activityLogErrorCodes.undoDone,
      activityLogErrorMessages.undoDone,
    ),
  [activityLogErrorCodes.undoExpired]: () =>
    new ConflictError(
      activityLogErrorCodes.undoExpired,
      activityLogErrorMessages.undoExpired,
    ),
  [activityLogErrorCodes.undoUnavailable]: () =>
    new ConflictError(
      activityLogErrorCodes.undoUnavailable,
      activityLogErrorMessages.undoUnavailable,
    ),
} as const;

function isUndoErrorCode(code: string): code is keyof typeof undoErrors {
  return code in undoErrors;
}

export function createSupabaseActivityLogRepository(
  supabase: SupabaseClient,
  logger: Logger,
): ActivityLogRepository {
  function loadFailed(operation: string, databaseCode?: string) {
    logger.error(`[activityLog] ${operation} failed`, { databaseCode });
    return toRepositoryError(
      activityLogErrorCodes.loadFailed,
      activityLogErrorMessages.loadFailed,
    );
  }

  return {
    async loadPage({ actorUserId, before, day, ledgerId, limit, targetType }) {
      const { data, error } = await supabase.rpc("load_ledger_activities", {
        p_actor_user_id: actorUserId,
        p_before_created_at: before?.createdAt ?? null,
        p_before_id: before?.id ?? null,
        p_day: day,
        p_ledger_id: ledgerId,
        p_limit: limit,
        p_target_type: targetType,
        p_time_zone: serverFallbackTimeZone,
      });
      if (error) throw loadFailed("load activities", error.code);
      return ((data ?? []) as ActivityRow[]).map(toLedgerActivity);
    },

    async loadDayCounts({ actorUserId, ledgerId, targetType }) {
      const { data, error } = await supabase.rpc(
        "load_ledger_activity_day_counts",
        {
          p_actor_user_id: actorUserId,
          p_ledger_id: ledgerId,
          p_target_type: targetType,
          p_time_zone: serverFallbackTimeZone,
        },
      );
      if (error) throw loadFailed("load activity day counts", error.code);
      return (data ?? []) as ActivityDayCount[];
    },

    async findRecurringAutoRecordIds(recordIds) {
      if (recordIds.length === 0) return [];
      const { data, error } = await supabase
        .from("recurring_entry_occurrence")
        .select("transaction_record_id")
        .eq("auto", true)
        .in("transaction_record_id", [...recordIds]);
      if (error) throw loadFailed("load recurring auto records", error.code);
      return (
        (data ?? []) as { transaction_record_id: string | null }[]
      ).flatMap((row) => row.transaction_record_id ?? []);
    },

    async findApiTokenActivityIds(activityIds) {
      if (activityIds.length === 0) return [];
      const { data, error } = await supabase
        .from("ledger_activity")
        .select("id")
        .not("api_token_id", "is", null)
        .in("id", [...activityIds]);
      if (error) throw loadFailed("load api token activities", error.code);
      return ((data ?? []) as { id: string }[]).map((row) => row.id);
    },

    async listMemberUserIds(ledgerId) {
      const { data, error } = await supabase
        .from("ledger_member")
        .select("user_id")
        .eq("ledger_id", ledgerId)
        .eq("status", "active");
      if (error) throw loadFailed("load member ids", error.code);
      return ((data ?? []) as { user_id: string }[]).map((row) => row.user_id);
    },

    async findMembers(ledgerId, userIds) {
      const ids = [...new Set(userIds)];
      if (ids.length === 0) return [];
      const [userResult, settingResult] = await Promise.all([
        supabase
          .from("app_user")
          .select("id, display_name, avatar_url")
          .in("id", ids),
        supabase
          .from("ledger_member_display_setting")
          .select("user_id, display_name, display_color")
          .eq("ledger_id", ledgerId)
          .in("user_id", ids),
      ]);
      if (userResult.error || settingResult.error) {
        throw loadFailed(
          "load members",
          userResult.error?.code ?? settingResult.error?.code,
        );
      }
      const settings = new Map(
        (
          (settingResult.data ?? []) as {
            user_id: string;
            display_name: string | null;
            display_color: string | null;
          }[]
        ).map((setting) => [setting.user_id, setting]),
      );
      return (
        (userResult.data ?? []) as {
          id: string;
          display_name: string;
          avatar_url: string | null;
        }[]
      ).map((user) => {
        const setting = settings.get(user.id);
        const color = setting?.display_color ?? null;
        return {
          avatarUrl: user.avatar_url,
          color: color && isThemeColorKey(color) ? color : null,
          name: setting?.display_name?.trim() || user.display_name,
          userId: user.id,
        };
      });
    },

    async findNames({ accountIds, categoryIds, merchantIds }) {
      const select = <T>(
        table: string,
        columns: string,
        ids: readonly string[],
      ) =>
        ids.length === 0
          ? Promise.resolve({ data: [] as T[], error: null })
          : supabase
              .from(table)
              .select(columns)
              .in("id", [...new Set(ids)]);
      const uniqueMerchantIds = [...new Set(merchantIds)];
      const [accounts, categories, merchants, aliases] = await Promise.all([
        select("account", "id, name, currency", accountIds),
        select("category", "id, name", categoryIds),
        select("merchant", "id, name", uniqueMerchantIds),
        uniqueMerchantIds.length === 0
          ? Promise.resolve({ data: [], error: null })
          : supabase
              .from("merchant_alias")
              .select("merchant_id, alias")
              .in("merchant_id", uniqueMerchantIds)
              .eq("is_archived", false)
              .eq("is_preferred", true),
      ]);
      const error =
        accounts.error ?? categories.error ?? merchants.error ?? aliases.error;
      if (error) throw loadFailed("load names", error.code);
      const rows = <T>(result: { data: unknown }) => (result.data ?? []) as T[];
      // 商家显示首选别名（#1125），与记账、列表一致。
      const preferredAliases = new Map(
        rows<{ merchant_id: string; alias: string }>(aliases).map((row) => [
          row.merchant_id,
          row.alias,
        ]),
      );
      return {
        accounts: Object.fromEntries(
          rows<{ id: string; name: string; currency: string }>(accounts).map(
            (row) => [row.id, { currency: row.currency, name: row.name }],
          ),
        ),
        categories: Object.fromEntries(
          rows<{ id: string; name: string }>(categories).map((row) => [
            row.id,
            row.name,
          ]),
        ),
        merchants: Object.fromEntries(
          rows<{ id: string; name: string }>(merchants).map((row) => [
            row.id,
            resolveMerchantDisplayName(row.name, preferredAliases.get(row.id)),
          ]),
        ),
      };
    },

    async undo(activityId) {
      const { data, error } = await supabase.rpc("undo_ledger_activity", {
        p_activity_id: activityId,
      });
      if (error) {
        const code = error.details?.trim() ?? "";
        if (isUndoErrorCode(code)) throw undoErrors[code]();
        logger.error("[activityLog] undo failed", {
          activityId,
          databaseCode: error.code,
        });
        throw toRepositoryError(
          activityLogErrorCodes.undoFailed,
          activityLogErrorMessages.undoFailed,
        );
      }
      const result = data as { undone: number; skipped: number };
      return { skipped: Number(result.skipped), undone: Number(result.undone) };
    },
  };
}
