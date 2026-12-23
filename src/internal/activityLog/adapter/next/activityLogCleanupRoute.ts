import "server-only";

import { executeActivityLogCleanup } from "internal/activityLog/activityLogCleanup";
import { handleCronJob } from "internal/shared/middleware/cronAuthorization";

/** Vercel Cron 使用 Authorization: Bearer <CRON_SECRET>；校验失败时不初始化 service_role。 */
export async function handleActivityLogCleanupRequest(
  request: Request,
  options: {
    cleanup?: () => Promise<unknown>;
    secret?: string;
  } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "activity log cleanup cron failed",
    failureMessage: "Cleanup failed",
    job: options.cleanup ?? (() => executeActivityLogCleanup()),
    logModule: "activityLog",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
