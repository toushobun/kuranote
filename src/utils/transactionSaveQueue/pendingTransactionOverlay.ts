import type {
  TransactionDateGroup,
  TransactionListItem,
  TransactionUploadStatus,
} from "types/transactions";
import {
  createTransactionAmountSummary,
  formatDateKey,
  formatDateLabel,
} from "utils/transactions";

import type { TransactionSaveQueueItem } from "./types";

/** 列表上叠加的待上传内容：新增的行、改过的行、删掉的行。 */
export type PendingTransactionOverlay = {
  added: TransactionListItem[];
  hiddenIds: ReadonlySet<string>;
  replaced: ReadonlyMap<string, TransactionListItem>;
  /** 余额调整编辑等没有预览内容的保存，只在原行上标记上传状态。 */
  statusById: ReadonlyMap<string, TransactionUploadStatus>;
};

export const emptyPendingTransactionOverlay: PendingTransactionOverlay = {
  added: [],
  hiddenIds: new Set(),
  replaced: new Map(),
  statusById: new Map(),
};

function getUploadStatus(
  queueItem: TransactionSaveQueueItem,
): TransactionUploadStatus | undefined {
  if (queueItem.appliedRecordId !== null) return undefined;
  return queueItem.status === "rejected" ? "failed" : "uploading";
}

/**
 * 把队列整理成列表叠加内容（#1270）。上传成功但列表还没刷新出正式记录时仍显示预览，
 * 刷新出来（列表里已有同 ID 的记录）后预览自动让位。
 */
export function buildPendingTransactionOverlay(
  queueItems: readonly TransactionSaveQueueItem[],
): PendingTransactionOverlay {
  const added: TransactionListItem[] = [];
  const hiddenIds = new Set<string>();
  const replaced = new Map<string, TransactionListItem>();
  const statusById = new Map<string, TransactionUploadStatus>();
  for (const queueItem of queueItems) {
    const uploadStatus = getUploadStatus(queueItem);
    if (queueItem.operation === "void") {
      if (queueItem.targetRecordId) hiddenIds.add(queueItem.targetRecordId);
      continue;
    }
    if (!queueItem.previewItem) {
      if (queueItem.targetRecordId && uploadStatus) {
        statusById.set(queueItem.targetRecordId, uploadStatus);
      }
      continue;
    }
    const item: TransactionListItem = {
      ...queueItem.previewItem,
      id: queueItem.targetRecordId ?? queueItem.appliedRecordId ?? queueItem.id,
      ...(uploadStatus ? { uploadStatus } : {}),
    };
    if (queueItem.targetRecordId) replaced.set(queueItem.targetRecordId, item);
    else added.push(item);
  }
  return { added, hiddenIds, replaced, statusById };
}

/**
 * 只保留已有记录的改动（换内容、标上传状态、隐藏删掉的行），不加新增的行。
 * 筛选、搜索结果等列表不知道新增的记录是否符合条件，只叠加列表里已有的行。
 */
export function withoutAddedPendingTransactions(
  overlay: PendingTransactionOverlay,
): PendingTransactionOverlay {
  return overlay.added.length === 0 ? overlay : { ...overlay, added: [] };
}

function sortByTimeDesc(items: TransactionListItem[]) {
  return [...items].sort((a, b) =>
    b.transaction_at.localeCompare(a.transaction_at),
  );
}

/**
 * 把叠加内容合进一个月的日期分组：改过的行换成新内容，删掉的行隐藏，
 * 新增的行放进对应日期（没有这一天就新建分组）。日期合计不变，上传后由服务器重算。
 * 按月份分组时传 monthKey，只放进这个月的行；其他分组（分类、账户等）不按月份过滤。
 */
export function applyPendingTransactionOverlay(
  groups: readonly TransactionDateGroup[],
  overlay: PendingTransactionOverlay,
  { currency, monthKey }: { currency: string; monthKey?: string },
): TransactionDateGroup[] {
  const existingIds = new Set(
    groups.flatMap((group) => group.items.map((item) => item.id)),
  );
  // 改了日期的记录要移到新日期下，和新增的行一起放。
  const moved: TransactionListItem[] = [];
  const byDate = new Map(
    groups.map((group) => {
      const items: TransactionListItem[] = [];
      for (const item of group.items) {
        if (overlay.hiddenIds.has(item.id)) continue;
        const replacement = overlay.replaced.get(item.id);
        const uploadStatus = overlay.statusById.get(item.id);
        const next =
          replacement ?? (uploadStatus ? { ...item, uploadStatus } : item);
        if (formatDateKey(next.transaction_at) === group.date) items.push(next);
        else moved.push(next);
      }
      return [group.date, { ...group, items }];
    }),
  );
  const added = overlay.added.filter((item) => !existingIds.has(item.id));
  for (const item of [...moved, ...added]) {
    const date = formatDateKey(item.transaction_at);
    if (monthKey !== undefined && !date.startsWith(monthKey)) continue;
    const group = byDate.get(date) ?? {
      date,
      items: [],
      label: formatDateLabel(date),
      summary: createTransactionAmountSummary(currency),
    };
    byDate.set(date, { ...group, items: [...group.items, item] });
  }
  return [...byDate.values()]
    .map((group) => ({ ...group, items: sortByTimeDesc(group.items) }))
    .filter((group) => group.items.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
}
