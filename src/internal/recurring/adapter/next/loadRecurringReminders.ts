import "server-only";

import { canWriteTransaction } from "internal/ledger";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { loadRecurringEntries } from "internal/recurring/adapter/next/loadRecurringViews";
import { loadNewTransactionView } from "internal/transaction/adapter/next/loadTransactionViews";
import { allAccountOptions } from "utils/recurring/recurringAccountOptions";
import {
  toRecurringReminders,
  type RecurringReminder,
} from "utils/recurring/recurringPending";

/**
 * 首页「待记账」：有记账权限时读出到期还没记的定期记账。
 * 有待记账时才读取商家、账户、分类的名称。
 */
export async function loadRecurringReminders(): Promise<RecurringReminder[]> {
  const { currentLedger } = await getCurrentLedgerContext();
  if (!currentLedger || !canWriteTransaction(currentLedger.currentUserRole)) {
    return [];
  }
  const { entries } = await loadRecurringEntries();
  if (!entries.some((entry) => entry.pendingDates.length > 0)) return [];
  const view = await loadNewTransactionView();
  return toRecurringReminders(entries, {
    accounts: allAccountOptions(view),
    categories: view.categoryOptions,
    merchants: view.merchantOptions,
  });
}
