import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";

/** 彻底删除（#1437）的件数：记录、别名、商家、商家分类、分类、账户，以及失败的件数。 */
export type DeletedDataPurgeSummary = Record<
  | "records"
  | "aliases"
  | "merchants"
  | "merchantTags"
  | "categories"
  | "accounts"
  | "failed",
  number
>;

export type ActivityLogCleanupSummary = {
  cleared: number;
  deleted: number;
  purged: DeletedDataPurgeSummary;
};

const purgeKeys = [
  "records",
  "aliases",
  "merchants",
  "merchantTags",
  "categories",
  "accounts",
  "failed",
] as const;

/**
 * 每天的定时清理：先彻底删除删除满 7 天、没被用到的数据（#1437），
 * 再把撤回期限过后的操作记录快照清掉，90 天后删整条（#1324）。只在 Cron 中使用 service_role。
 */
export async function executeActivityLogCleanup(
  supabase: SupabaseClient = createServiceRoleSupabaseClient(),
): Promise<ActivityLogCleanupSummary> {
  const { data, error } = await supabase.rpc("cleanup_ledger_activity");
  if (error || !data || typeof data !== "object")
    throw new Error("activity_log_cleanup_failed");
  const summary = data as {
    cleared?: unknown;
    deleted?: unknown;
    purged?: Partial<Record<(typeof purgeKeys)[number], unknown>>;
  };
  return {
    cleared: Number(summary.cleared ?? 0),
    deleted: Number(summary.deleted ?? 0),
    purged: Object.fromEntries(
      purgeKeys.map((key) => [key, Number(summary.purged?.[key] ?? 0)]),
    ) as DeletedDataPurgeSummary,
  };
}
