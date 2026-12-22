import type { ReactNode } from "react";

import type { TransactionListItem } from "types/transactions";
import { createMemoryQueueStorage } from "utils/transactionSaveQueue/queueStorage";
import { createTransactionSaveQueue } from "utils/transactionSaveQueue/transactionSaveQueue";
import type { TransactionSaveQueueEntry } from "utils/transactionSaveQueue/types";

import { TransactionSaveQueueProvider } from "./TransactionSaveQueueProvider";

export const storyQueueLedgerId = "00000000-0000-4000-8000-000000000032";

export const storyPendingItem: TransactionListItem = {
  account_currency: "JPY",
  account_name: "💴 日元现金",
  amount: "2858",
  categoryItems: [
    {
      amount: "2858",
      categoryName: "🥬 做饭食材/调料",
      categoryType: "expense",
      parentCategoryName: "🍽️ 饮食",
    },
  ],
  converted_amount: null,
  created_at: "2026-12-22T03:00:00.000Z",
  id: "12700000-0000-4000-8000-000000000001",
  merchant_icon_url: null,
  merchant_name: "業務スーパー",
  note: null,
  recorder_name: null,
  transaction_at: "2026-12-22T03:00:00.000Z",
  type: "expense",
};

export function createStoryQueueEntry(
  overrides: Partial<TransactionSaveQueueEntry>,
): TransactionSaveQueueEntry {
  return {
    attempts: 0,
    createdAt: 0,
    error: null,
    fields: [],
    id: storyPendingItem.id,
    ledgerId: storyQueueLedgerId,
    operation: "create",
    previewItem: storyPendingItem,
    status: "pending",
    targetRecordId: null,
    ...overrides,
  };
}

/** Storybook 用：放好待上传内容、上传一直不返回的队列。 */
export function StoryTransactionSaveQueue({
  children,
  entries,
}: {
  children: ReactNode;
  entries: TransactionSaveQueueEntry[];
}) {
  const queue = createTransactionSaveQueue({
    isOnline: () => false,
    storage: createMemoryQueueStorage(entries),
    submit: () => new Promise(() => undefined),
  });
  return (
    <TransactionSaveQueueProvider ledgerId={storyQueueLedgerId} queue={queue}>
      {children}
    </TransactionSaveQueueProvider>
  );
}
