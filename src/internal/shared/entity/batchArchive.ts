/**
 * 商家、分类多选删除（#1327）的结果：删了几个；没删的（已经被删除、系统分类等）只计数。
 */
export type BatchArchiveSummary = {
  deletedCount: number;
  skippedCount: number;
};
