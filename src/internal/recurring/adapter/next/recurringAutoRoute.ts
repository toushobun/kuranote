import "server-only";

import { executeRecurringAutoEntries } from "internal/recurring/recurringAutoRun";
import { handleCronJob } from "internal/shared/middleware/cronAuthorization";

/** 定期记账「自动记下」：Vercel Cron 每天调用；校验失败时不初始化 service_role。 */
export async function handleRecurringAutoRequest(
  request: Request,
  options: { run?: () => Promise<unknown>; secret?: string } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "recurring auto cron failed",
    failureMessage: "Recurring entries failed",
    job: options.run ?? executeRecurringAutoEntries,
    logModule: "recurring",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
