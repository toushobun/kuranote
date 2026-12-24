import "server-only";

import { createRecurringAutoRepository } from "internal/recurring/repository/recurringEntryRepository";
import { runRecurringAutoEntries } from "internal/recurring/service/recurringAutoService";
import { createLogger } from "internal/shared/logging/logger";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";
import { isRestDay } from "lib/holidays/holidayCalendar";

/**
 * 定期记账「自动记下」：只在服务端后台使用 service_role，以各规则创建人的身份写入。
 * 给了账本时只处理这个账本（打开 App 时），不给时处理全部（每日 Cron）。
 */
export function executeRecurringAutoEntries(ledgerId?: string) {
  return runRecurringAutoEntries({
    isRestDay,
    ledgerId,
    logger: createLogger("recurring-auto"),
    repository: createRecurringAutoRepository(
      createServiceRoleSupabaseClient(),
    ),
  });
}
