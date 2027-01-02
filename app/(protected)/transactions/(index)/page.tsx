import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { unstable_rethrow } from "next/navigation";

import { transactionResultValues } from "config/paths";
import {
  loadStep4TransactionGroupView,
  loadTransactionFilterOptions,
  loadTransactionMerchantTotal,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { transactionsPageActions } from "./transactionsPageActions";
import type { TransactionSaveResult } from "templates/transactions/Transactions";
import { TransactionsCachedView } from "templates/transactions/TransactionsCachedPage";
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
    <TransactionsCachedView
      cacheable={loadErrorMessage === null}
      data={{
        errorMessage: loadErrorMessage,
        filterOptions,
        initialFilters: filters,
        initialMerchantTotal: merchantTotal,
        returnTo,
        timeGroupView,
      }}
      staticProps={{
        ...transactionsPageActions,
        saveResult: getTransactionSaveResult(
          typeof params.result === "string" ? params.result : undefined,
        ),
      }}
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
