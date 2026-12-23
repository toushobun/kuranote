import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";

export type ActivityLogCleanupSummary = { cleared: number; deleted: number };

/** 操作记录（#1324）定时清理：撤回期限过后删快照，90 天后删整条。只在 Cron 中使用 service_role。 */
export async function executeActivityLogCleanup(
  supabase: SupabaseClient = createServiceRoleSupabaseClient(),
): Promise<ActivityLogCleanupSummary> {
  const { data, error } = await supabase.rpc("cleanup_ledger_activity");
  if (error || !data || typeof data !== "object")
    throw new Error("activity_log_cleanup_failed");
  const summary = data as Partial<ActivityLogCleanupSummary>;
  return {
    cleared: Number(summary.cleared ?? 0),
    deleted: Number(summary.deleted ?? 0),
  };
}
