import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { unstable_rethrow } from "next/navigation";

import { transactionResultValues } from "config/paths";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadStep4TransactionGroupItems,
  loadStep4TransactionGroupPage,
  loadStep4TransactionGroupView,
  loadTransactionFilterOptions,
  loadTransactionMerchantTotal,
} from "internal/transaction/adapter/next/loadTransactionViews";
import {
  TransactionsTemplate,
  type TransactionSaveResult,
} from "templates/transactions/Transactions";
import { parseTransactionListDisplaySettings } from "templates/transactions/transactionListUrl";
import {
  emptyTransactionFilterOptions,
  type MerchantSpendingTotal,
  type TransactionFilterOptions,
  type TransactionTimeGroupViewData,
} from "types/transactions";
import { transactionListPageErrorMessages } from "utils/transactionMessages";

function getTransactionSaveResult(
  result: string | undefined,
): TransactionSaveResult | null {
  if (result === transactionResultValues.created) return "created";
  if (result === transactionResultValues.deleted) return "deleted";
  if (result === transactionResultValues.updated) return "updated";
  return null;
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [noLedgerPage, params] = await Promise.all([
    loadNoLedgerPage("transactions"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  // 网址里的分组与筛选（#1279）：从记录页返回时恢复。
  const { filters, groupBy, returnTo } =
    parseTransactionListDisplaySettings(params);

  let timeGroupView: TransactionTimeGroupViewData = {
    ...emptyTimeGroupView,
    groupBy,
  };
  let filterOptions: TransactionFilterOptions = emptyTransactionFilterOptions;
  let merchantTotal: MerchantSpendingTotal | null = null;
  let loadErrorMessage: string | null = null;

  try {
    [timeGroupView, filterOptions, merchantTotal] = await Promise.all([
      loadStep4TransactionGroupView(groupBy, filters),
      loadTransactionFilterOptions(),
      // 商家合计读不到时只是不显示合计卡，不影响明细。
      loadTransactionMerchantTotal(filters).catch(() => null),
    ]);
  } catch (error) {
    unstable_rethrow(error);
    loadErrorMessage = transactionListPageErrorMessages.initialLoadFailed;
  }

  return (
    <TransactionsTemplate
      deleteTransactionsAction={voidTransactions}
      errorMessage={loadErrorMessage}
      filterOptions={filterOptions}
      initialFilters={filters}
      initialMerchantTotal={merchantTotal}
      loadFilteredGroupItemsAction={loadStep4TransactionGroupItems}
      loadFilteredGroupsAction={loadStep4TransactionGroupPage}
      loadGroupViewAction={loadStep4TransactionGroupView}
      loadMerchantTotalAction={loadTransactionMerchantTotal}
      returnTo={returnTo}
      saveResult={getTransactionSaveResult(
        typeof params.result === "string" ? params.result : undefined,
      )}
      timeGroupView={timeGroupView}
    />
  );
}

const emptyTimeGroupView: TransactionTimeGroupViewData = {
  groupBy: "month",
  groups: [],
  initialDateGroupsByGroupId: {},
  initialExpandedGroupId: null,
  initialNextItemOffsetByGroupId: {},
  nextOffset: null,
};
