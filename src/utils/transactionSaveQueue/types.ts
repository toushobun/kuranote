import type {
  QueuedTransactionOperation,
  QueuedTransactionResult,
  QueuedTransactionSubmission,
} from "internal/transaction/adapter/next/queuedTransactionOperation";
import type { TransactionListItem } from "types/transactions";

/**
 * 手机本地队列里的一次记账保存（#1270）。
 * pending：等待或正在上传；rejected：服务器拒绝，需要用户处理。
 */
export type TransactionSaveQueueEntry = {
  /** 请求 ID，服务端靠它保证同一次保存只写入一次。 */
  id: string;
  ledgerId: string;
  operation: QueuedTransactionOperation;
  fields: [string, string][];
  createdAt: number;
  /** 编辑、删除的原记录；新增为 null。 */
  targetRecordId: string | null;
  /** 列表与「待上传」页显示用的预览；删除、余额调整编辑没有新内容时为 null。 */
  previewItem: TransactionListItem | null;
  status: "pending" | "rejected";
  /** 最近一次失败的原因（临时失败也会记录，便于在待上传页说明）。 */
  error: string | null;
  attempts: number;
};

/** 页面看到的状态：在内存里补上「正在上传」与刚上传成功的记录。 */
export type TransactionSaveQueueItem = TransactionSaveQueueEntry & {
  uploading: boolean;
  /** 上传成功后短暂保留，等列表刷新出服务器上的正式记录再消失。 */
  appliedRecordId: string | null;
};

export type SubmitQueuedTransaction = (
  submission: QueuedTransactionSubmission,
) => Promise<QueuedTransactionResult>;
