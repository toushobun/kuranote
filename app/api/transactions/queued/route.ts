import { handleQueuedTransactionRequest } from "internal/transaction/adapter/next/queuedTransactionRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 记账后台上传（#1270）：浏览器本地队列逐笔调用。 */
export async function POST(request: Request) {
  return handleQueuedTransactionRequest(request);
}
