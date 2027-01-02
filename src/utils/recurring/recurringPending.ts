import {
  isCompleteRecurringTemplate,
  type RecurringEntryView,
} from "internal/recurring";
import type { TransactionEntryMethod } from "types/transactions";

import {
  summarizeRecurringTemplate,
  type RecurringTemplateLookups,
  type RecurringTemplateSummary,
} from "./recurringTemplateSummary";

export type RecurringPendingItem = {
  dueDate: string;
  entry: RecurringEntryView;
};

/** 同一条定期记账的同一个到期日。 */
export function recurringOccurrenceKey(entryId: string, dueDate: string) {
  return `${entryId}:${dueDate}`;
}

/** 到期待记的日期，早的在前。 */
export function listRecurringPendingItems(
  entries: readonly RecurringEntryView[],
): RecurringPendingItem[] {
  return entries
    .flatMap((entry) =>
      entry.pendingDates.map((dueDate) => ({ dueDate, entry })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** 名称：自己起的名字，没有时用商家或账户。 */
export function recurringEntryTitle(
  entry: RecurringEntryView,
  summary: RecurringTemplateSummary,
) {
  return entry.name ?? summary.title;
}

/** 从待记账打开记一笔时的方式。 */
export function recurringEntryMethod(
  entry: RecurringEntryView,
): TransactionEntryMethod {
  return entry.template.type === "transfer" ? "transfer" : "merchant";
}

/** 首页「待记账」的一行（服务端先算好，不把所有商家、账户传给首页）。 */
export type RecurringReminder = {
  /** 内容没填完整（待输入）时为 null。 */
  amount: number | null;
  avatar: RecurringTemplateSummary["avatar"];
  currency: string;
  dueDate: string;
  entryId: string;
  method: TransactionEntryMethod;
  title: string;
};

export function toRecurringReminders(
  entries: readonly RecurringEntryView[],
  lookups: RecurringTemplateLookups,
): RecurringReminder[] {
  return listRecurringPendingItems(entries).map(({ dueDate, entry }) => {
    const summary = summarizeRecurringTemplate(entry.template, lookups);
    return {
      amount: isCompleteRecurringTemplate(entry.template)
        ? summary.amount
        : null,
      avatar: summary.avatar,
      currency: summary.currency,
      dueDate,
      entryId: entry.id,
      method: recurringEntryMethod(entry),
      title: recurringEntryTitle(entry, summary),
    };
  });
}
