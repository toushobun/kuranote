import { handleRecurringAutoRequest } from "internal/recurring/adapter/next/recurringAutoRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** 由 Vercel Cron 每天 UTC 16:10（日本 1:10、中国 0:10）调用。 */
export async function GET(request: Request) {
  return handleRecurringAutoRequest(request);
}
