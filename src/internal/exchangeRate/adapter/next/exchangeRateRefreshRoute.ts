import "server-only";

import { handleCronJob } from "internal/shared/middleware/cronAuthorization";
import { executeExchangeRateRefresh } from "internal/exchangeRate";

export async function handleExchangeRateRefreshRequest(
  request: Request,
  options: { secret?: string; refresh?: () => Promise<unknown> } = {},
): Promise<Response> {
  return handleCronJob(request, {
    failureLog: "daily refresh failed",
    failureMessage: "Exchange rate refresh failed",
    job: options.refresh ?? executeExchangeRateRefresh,
    logModule: "exchangeRate",
    secret: options.secret ?? process.env.CRON_SECRET,
  });
}
