import "server-only";

import { createRecurringAutoRepository } from "internal/recurring/repository/recurringEntryRepository";
import { runRecurringAutoEntries } from "internal/recurring/service/recurringAutoService";
import { createLogger } from "internal/shared/logging/logger";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";
import { isRestDay } from "lib/holidays/holidayCalendar";

/** 定期记账「自动记下」：只在 Cron 中使用 service_role，以各规则创建人的身份写入。 */
export function executeRecurringAutoEntries() {
  return runRecurringAutoEntries({
    isRestDay,
    logger: createLogger("recurring-auto"),
    repository: createRecurringAutoRepository(
      createServiceRoleSupabaseClient(),
    ),
  });
}
