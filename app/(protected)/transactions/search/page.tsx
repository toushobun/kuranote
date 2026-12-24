import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import { unstable_rethrow } from "next/navigation";

import {
  loadTransactionSearchGroupItems,
  loadTransactionSearchGroupPage,
  loadTransactionSearchView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import {
  emptyTransactionSearchView,
  normalizeTransactionSearchQuery,
} from "internal/transaction";
import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import type { TransactionSearchView } from "types/transactions";
import { transactionSearchPageErrorMessages } from "utils/transactionMessages";

export default async function TransactionSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [noLedgerPage, params] = await Promise.all([
    loadNoLedgerPage("transactionSearch"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const query = normalizeSearchParam(params.q);
  let searchView: TransactionSearchView = emptyTransactionSearchView;
  let errorMessage: string | null = null;

  if (query) {
    try {
      searchView = await loadTransactionSearchView(query);
    } catch (error) {
      unstable_rethrow(error);
      errorMessage = transactionSearchPageErrorMessages.initialLoadFailed;
    }
  }

  return (
    <TransactionSearchTemplate
      deleteTransactionsAction={voidTransactions}
      errorMessage={errorMessage}
      initialQuery={query}
      loadGroupItemsAction={loadTransactionSearchGroupItems}
      loadGroupPageAction={loadTransactionSearchGroupPage}
      searchView={searchView}
    />
  );
}

function normalizeSearchParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return normalizeTransactionSearchQuery(rawValue ?? "");
}
