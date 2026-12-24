import type { Context } from "hono";

import type { AppEnv } from "internal/appEnv";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";

/**
 * API 按 ledgerId 操作账本时，先确认当前用户是该账本的有效成员，
 * 取得 Service 需要的账本信息（网页端用的是当前账本）。
 */
export async function requireAccessibleLedger(
  c: Context<AppEnv>,
  ledgerId: string,
) {
  const userId = requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const currentLedger = await c
    .get("container")
    .ledger.currentLedgerService.getAccessibleLedger({ ledgerId, userId });
  return { currentLedger, userId };
}
