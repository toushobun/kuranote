import { z } from "zod";

/** 记账后台上传（#1270）支持的保存操作，对应现有的 4 个记账 Server Action。 */
export const queuedTransactionOperations = [
  "create",
  "saveEdit",
  "void",
  "updateBalanceAdjustment",
] as const;

export type QueuedTransactionOperation =
  (typeof queuedTransactionOperations)[number];

const maxQueuedFieldCount = 1000;
const maxQueuedFieldLength = 4000;

/** 客户端队列提交给服务端的一次保存：请求 ID、所属账本、操作与表单字段。 */
export const queuedTransactionSubmissionSchema = z.object({
  fields: z
    .array(
      z.tuple([
        z.string().min(1).max(200),
        z.string().max(maxQueuedFieldLength),
      ]),
    )
    .max(maxQueuedFieldCount),
  ledgerId: z.string().uuid(),
  operation: z.enum(queuedTransactionOperations),
  requestId: z.string().uuid(),
});

export type QueuedTransactionSubmission = z.infer<
  typeof queuedTransactionSubmissionSchema
>;

/**
 * applied：已写入（含重发前已写入过）；rejected：服务器拒绝，需要用户处理；
 * retry：数据库等临时问题，稍后自动重试。网络中断由客户端直接捕获。
 */
export type QueuedTransactionResult =
  | { status: "applied"; transactionRecordId: string | null }
  | { status: "rejected"; error: string }
  | { status: "retry"; error: string };
