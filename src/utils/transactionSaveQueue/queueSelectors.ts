import type { TransactionSaveQueueItem } from "./types";

/** 自动重试这么多次仍没传上，就在列表顶部提醒用户。 */
export const pendingUploadAttentionAttempts = 2;

/** 还没传到服务器的保存（不含刚上传成功、等列表刷新的）。 */
export function getUnsyncedQueueItems(
  items: readonly TransactionSaveQueueItem[],
) {
  return items.filter((item) => item.appliedRecordId === null);
}

/** 需要提醒用户的保存：服务器拒绝，或自动重试几次仍失败。 */
export function needsUploadAttention(item: TransactionSaveQueueItem) {
  return (
    item.appliedRecordId === null &&
    (item.status === "rejected" ||
      item.attempts >= pendingUploadAttentionAttempts)
  );
}
