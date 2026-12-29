import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import { unstable_rethrow } from "next/navigation";

import {
  loadTransactionSearchGroupItems,
  loadTransactionSearchGroupPage,
  loadTransactionSearchMerchantHits,
  loadTransactionSearchView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import {
  emptyTransactionSearchView,
  normalizeTransactionSearchQuery,
} from "internal/transaction";
import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import type {
  TransactionSearchMerchantHit,
  TransactionSearchView,
} from "types/transactions";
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
  let merchantHits: TransactionSearchMerchantHit[] = [];
  let errorMessage: string | null = null;

  if (query) {
    try {
      [searchView, merchantHits] = await Promise.all([
        loadTransactionSearchView(query),
        // 命中商家读不到时只是不显示商家卡，不影响搜索结果。
        loadTransactionSearchMerchantHits(query).catch(() => []),
      ]);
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
      merchantHits={merchantHits}
      searchView={searchView}
    />
  );
}

function normalizeSearchParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return normalizeTransactionSearchQuery(rawValue ?? "");
}
