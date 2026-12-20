import "server-only";

import { executeImportJobCleanup } from "internal/dataImport/importJobCleanup";
import { handleCronJob } from "internal/shared/middleware/cronAuthorization";

/** Vercel Cron 使用 Authorization: Bearer <CRON_SECRET>；校验失败时不初始化 service_role。 */
export async function handleImportJobCleanupRequest(
  request: Request,
  options: {
    cleanup?: () => Promise<unknown>;
    secret?: string;
  } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "import job cleanup cron failed",
    failureMessage: "Cleanup failed",
    job: options.cleanup ?? executeImportJobCleanup,
    logModule: "dataImport",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
