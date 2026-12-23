import "server-only";

import { after } from "next/server";

import { executeRecurringAutoEntries } from "internal/recurring/recurringAutoRun";
import { createLogger } from "internal/shared/logging/logger";

/**
 * 打开 App 时，在页面返回之后补上当前账本到点的「自动记下」（不拖慢页面）。
 * 每日 Cron 只跑一次，靠这里让设定时刻之后不久就能记下。
 */
export function scheduleRecurringAutoEntries(ledgerId: string) {
  after(async () => {
    try {
      await executeRecurringAutoEntries(ledgerId);
    } catch {
      createLogger("recurring-auto").error("[recurring] auto on visit failed", {
        ledgerId,
      });
    }
  });
}
