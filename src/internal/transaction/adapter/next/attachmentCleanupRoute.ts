import "server-only";

import { handleCronJob } from "internal/shared/middleware/cronAuthorization";
import { executeAttachmentCleanup } from "internal/transaction/attachmentCleanup";

/**
 * Vercel Cron 使用 Authorization: Bearer <CRON_SECRET>。
 * 校验失败时不得初始化 service_role 客户端，也不能泄露鉴权细节。
 */
export async function handleAttachmentCleanupRequest(
  request: Request,
  options: {
    secret?: string;
    cleanup?: () => Promise<unknown>;
  } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "attachment cleanup cron failed",
    failureMessage: "Cleanup failed",
    job: options.cleanup ?? executeAttachmentCleanup,
    logModule: "transaction",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
