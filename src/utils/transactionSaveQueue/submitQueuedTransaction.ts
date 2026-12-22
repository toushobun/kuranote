import { queuedTransactionApiPath } from "config/paths";
import type { QueuedTransactionResult } from "internal/transaction/adapter/next/queuedTransactionOperation";

import type { SubmitQueuedTransaction } from "./types";

/**
 * 把一次保存传到服务器（#1270）。登录过期被转去登录页、服务器出错等拿不到结果的情况
 * 一律抛错，由队列按临时失败重试（同一请求 ID 重发不会重复写入）。
 */
export const submitQueuedTransaction: SubmitQueuedTransaction = async (
  submission,
) => {
  const response = await fetch(queuedTransactionApiPath, {
    body: JSON.stringify(submission),
    headers: { "content-type": "application/json" },
    method: "POST",
    redirect: "manual",
  });
  if (!response.ok) {
    throw new Error(`queued transaction upload failed: ${response.status}`);
  }
  return (await response.json()) as QueuedTransactionResult;
};
