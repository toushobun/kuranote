import "server-only";

import { handleCronJob } from "internal/shared/middleware/cronAuthorization";
import { executeMerchantPresetIconRefresh } from "internal/ledger/merchantPresetIcons";

export async function handleMerchantPresetIconRequest(
  request: Request,
  options: { secret?: string; refresh?: () => Promise<unknown> } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "merchant preset icon refresh failed",
    failureMessage: "Merchant preset icon refresh failed",
    job: options.refresh ?? (() => executeMerchantPresetIconRefresh()),
    logModule: "ledger",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
