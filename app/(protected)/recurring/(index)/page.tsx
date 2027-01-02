import { skipRecurringOccurrence } from "internal/recurring/adapter/next/actions";
import { loadRecurringEntries } from "internal/recurring/adapter/next/loadRecurringViews";
import { loadNewTransactionView } from "internal/transaction/adapter/next/loadTransactionViews";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { RecurringEntriesTemplate } from "templates/recurring/RecurringEntries/RecurringEntries";
import { allAccountOptions } from "utils/recurring/recurringAccountOptions";

export default async function RecurringEntriesPage() {
  const noLedgerPage = await loadNoLedgerPage("recurring");
  if (noLedgerPage) return noLedgerPage;
  const [{ canWrite, entries }, view] = await Promise.all([
    loadRecurringEntries(),
    loadNewTransactionView(),
  ]);
  return (
    <RecurringEntriesTemplate
      canWrite={canWrite}
      entries={entries}
      lookups={{
        accounts: allAccountOptions(view),
        categories: view.categoryOptions,
        merchants: view.merchantOptions,
      }}
      skipAction={skipRecurringOccurrence}
    />
  );
}
