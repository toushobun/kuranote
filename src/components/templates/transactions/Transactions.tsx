"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { EmptyState } from "molecules/ui/EmptyState";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { MerchantSpendingTotalCard } from "organisms/merchants/MerchantSpendingTotalCard/MerchantSpendingTotalCard";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { useTransactionListViewState } from "organisms/transactions/TransactionMonthList/useTransactionListViewState";
import { PendingUploadBanner } from "organisms/transactions/TransactionSaveQueue/PendingUploadBanner";
import { usePendingTransactionOverlay } from "organisms/transactions/TransactionSaveQueue/usePendingTransactionOverlay";
import { useClearQueryParam } from "templates/useClearQueryParam";
import { designTokens } from "theme/theme";
import { openKeyboardBeforeNavigation } from "utils/keyboardProxy";
import {
  emptyTransactionFilterOptions,
  type MerchantSpendingTotal,
  type TransactionBatchVoidAction,
  type TransactionFilterOptions,
  type TransactionFilters,
  type TransactionGroupBy,
  type TransactionGroupPage,
  type TransactionMonthPage,
  type TransactionTimeGroupViewData,
} from "types/transactions";

import { TransactionActiveFilterBar } from "./TransactionActiveFilterBar/TransactionActiveFilterBar";
import { TransactionFilterSheet } from "./TransactionFilterSheet/TransactionFilterSheet";
import { transactionFilterMessages } from "./transactionFilterConfig";
import { TransactionsStickyHeader } from "./TransactionsStickyHeader";
import { consumePendingFilterOpen } from "./TransactionsPageHeader/pendingFilterOpen";
import { TransactionsPageHeader } from "./TransactionsPageHeader/TransactionsPageHeader";
import { TransactionsSkeleton } from "./TransactionsSkeleton";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "./transactionsPageLayout";
import { useTransactionBatchDelete } from "./useTransactionBatchDelete";
import {
  type MerchantFilterTotalAction,
  useMerchantFilterTotal,
} from "./useMerchantFilterTotal";
import { useTransactions } from "./useTransactions";

export type TransactionSaveResult = "created" | "deleted" | "updated";

type TransactionsTemplateProps = {
  /** 多选后批量删除（#1327）。不传时不显示「选择」。 */
  deleteTransactionsAction?: TransactionBatchVoidAction;
  errorMessage: string | null;
  filterOptions?: TransactionFilterOptions;
  /** 网址里带的筛选（#1279）。 */
  initialFilters?: TransactionFilters;
  /** 网址里筛选了某个商家时，服务端读好的商家合计（#1502）。 */
  initialMerchantTotal?: MerchantSpendingTotal | null;
  isLoading?: boolean;
  loadFilteredGroupItemsAction?: (
    groupBy: TransactionGroupBy,
    groupKey: string,
    offset: number,
    filters: TransactionFilters,
  ) => Promise<TransactionMonthPage>;
  loadFilteredGroupsAction?: (
    groupBy: TransactionGroupBy,
    offset: number,
    filters: TransactionFilters,
  ) => Promise<TransactionGroupPage>;
  loadGroupItemsAction?: (
    groupKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadGroupViewAction?: (
    groupBy: TransactionGroupBy,
    filters: TransactionFilters,
  ) => Promise<TransactionTimeGroupViewData>;
  loadMerchantTotalAction?: MerchantFilterTotalAction;
  loadMoreGroupsAction?: (offset: number) => Promise<TransactionGroupPage>;
  /** 从统计页排行点进来时的返回目标（#1337）。 */
  returnTo?: string;
  saveResult?: TransactionSaveResult | null;
  timeGroupView: TransactionTimeGroupViewData;
};

export function TransactionsTemplate({
  deleteTransactionsAction,
  errorMessage,
  filterOptions = emptyTransactionFilterOptions,
  initialFilters,
  initialMerchantTotal = null,
  isLoading = false,
  loadFilteredGroupItemsAction,
  loadFilteredGroupsAction,
  loadGroupItemsAction,
  loadGroupViewAction,
  loadMerchantTotalAction,
  loadMoreGroupsAction,
  returnTo,
  saveResult = null,
  timeGroupView,
}: TransactionsTemplateProps) {
  const [activeSaveResult] = useState(saveResult);
  const [isSaveSuccessOpen, setIsSaveSuccessOpen] = useState(
    saveResult !== null,
  );
  const router = useRouter();
  const clearResultParam = useClearQueryParam("result");

  const {
    activeFilterChips,
    appliedFilterKey,
    appliedFilters,
    clearFilters,
    closeFilterDialog,
    displayLoading,
    draftFilters,
    draftGroupBy,
    filterDialogErrorMessage,
    groupView,
    hasActiveDisplaySettings,
    isClearingFilters,
    isFilterOpen,
    isPending,
    loadGroupItems,
    loadMoreGroups,
    loadingFilterChips,
    onApplyDraftFilters,
    onChangeDraftFilters,
    onChangeDraftGroupBy,
    openFilterDialog,
    refreshView,
    removeFilter,
    resetDraftFilters,
    showFilterEmptyState,
    viewVersion,
  } = useTransactions({
    filterOptions,
    initialFilters,
    isLoading,
    loadFilteredGroupItemsAction,
    loadFilteredGroupsAction,
    loadGroupItemsAction,
    loadGroupViewAction,
    loadMoreGroupsAction,
    returnTo,
    timeGroupView,
  });
  // 加载骨架时点了筛选：页面出来后直接打开。
  useEffect(() => {
    if (consumePendingFilterOpen()) openFilterDialog();
    // 只在页面出来时看一次。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 有筛选、自定义分组时不知道新增的记录是否符合条件，只叠加已有行的改动。
  const pendingOverlay = usePendingTransactionOverlay({
    includeAddedRows: !hasActiveDisplaySettings,
  });

  const merchantTotal = useMerchantFilterTotal({
    filters: appliedFilters,
    initialTotal: initialMerchantTotal,
    loadAction: loadMerchantTotalAction,
    reloadKey: `${appliedFilterKey}|${viewVersion}`,
  });
  const merchantTotalMerchant = merchantTotal
    ? filterOptions.merchants.find(
        (merchant) => merchant.id === merchantTotal.merchantId,
      )
    : undefined;

  const listViewState = useTransactionListViewState(groupView.groupBy);
  const batchDelete = useTransactionBatchDelete({
    deleteAction: deleteTransactionsAction,
    onDeleted() {
      // 重新读取后列表重新挂载，按这里记下的展开分组与滚动位置恢复。
      const saved = listViewState.read();
      listViewState.write({
        expandedGroupIds:
          saved?.expandedGroupIds ??
          (groupView.initialExpandedGroupId
            ? [groupView.initialExpandedGroupId]
            : []),
        scrollY: globalThis.scrollY,
      });
      void refreshView();
    },
  });
  const { selection } = batchDelete;

  function closeSaveSuccessDialog() {
    setIsSaveSuccessOpen(false);

    clearResultParam();
  }

  function openSearchPage() {
    // 点搜索直接弹出键盘，搜索页输入框聚焦后接手（#1373）。
    openKeyboardBeforeNavigation();
    router.push(routePaths.transactionsSearch);
  }

  const displayContentLoading = displayLoading || isClearingFilters;
  const canSelect =
    batchDelete.enabled &&
    !displayContentLoading &&
    !errorMessage &&
    groupView.groups.length > 0;

  return (
    <Box data-page-background="transactions" sx={transactionPageFrameSx}>
      <Stack spacing={2.2} sx={transactionPageContentSx}>
        <TransactionsStickyHeader>
          {selection.active ? (
            <ListSelectionHeader
              selection={selection}
              unit={translate("transaction.batchDelete.unit")}
            />
          ) : (
            <TransactionsPageHeader
              hasActiveDisplaySettings={hasActiveDisplaySettings}
              onFilter={openFilterDialog}
              onSearch={openSearchPage}
              onSelect={canSelect ? () => selection.enter() : undefined}
              returnTo={returnTo}
            />
          )}
        </TransactionsStickyHeader>

        {displayContentLoading ? (
          <Stack spacing={1.3}>
            {loadingFilterChips.length > 0 ? (
              <TransactionActiveFilterBar
                chips={loadingFilterChips}
                disabled
                onClear={clearFilters}
                onRemove={removeFilter}
              />
            ) : null}
            <TransactionsSkeleton />
          </Stack>
        ) : errorMessage ? (
          <EmptyState
            action={
              <Button
                onClick={() => globalThis.location.reload()}
                sx={{
                  "@media (hover: hover)": {
                    "&:hover": {
                      bgcolor: "var(--user-theme-field-card-selected-bg)",
                    },
                  },
                  bgcolor: "var(--user-theme-action-bg)",
                  borderRadius: `${designTokens.radius.full}px`,
                  color: "var(--user-theme-action-text)",
                  fontWeight: 900,
                  px: 2.4,
                }}
                variant="contained"
              >
                {translate("transactionUi.Transactions.retry")}
              </Button>
            }
            description={errorMessage}
            title={translate("transactionUi.Transactions.loadFailed")}
          />
        ) : (
          <>
            <PendingUploadBanner />
            {activeFilterChips.length > 0 ? (
              <TransactionActiveFilterBar
                chips={activeFilterChips}
                onClear={clearFilters}
                onRemove={removeFilter}
              />
            ) : null}
            {merchantTotal && merchantTotalMerchant && !showFilterEmptyState ? (
              <MerchantSpendingTotalCard
                merchant={{
                  iconUrl: merchantTotalMerchant.icon_url,
                  id: merchantTotalMerchant.id,
                  name: merchantTotalMerchant.name,
                }}
                total={merchantTotal}
              />
            ) : null}
            {showFilterEmptyState ? (
              <EmptyState title={transactionFilterMessages.noResults} />
            ) : (
              <ListBatchDeleteScope batchDelete={batchDelete}>
                <TransactionMonthList
                  key={`${viewVersion}:${groupView.groupBy}:${appliedFilterKey}:${groupView.groups
                    .map((group) => group.id)
                    .join("|")}`}
                  loadGroupItemsAction={loadGroupItems}
                  loadMoreGroupsAction={loadMoreGroups}
                  pendingOverlay={pendingOverlay}
                  timeGroupView={groupView}
                />
              </ListBatchDeleteScope>
            )}
          </>
        )}

        <TransactionFilterSheet
          draftFilters={draftFilters}
          draftGroupBy={draftGroupBy}
          errorMessage={filterDialogErrorMessage}
          filterOptions={filterOptions}
          isPending={isPending}
          onApply={onApplyDraftFilters}
          onChangeFilters={onChangeDraftFilters}
          onChangeGroupBy={onChangeDraftGroupBy}
          onClose={closeFilterDialog}
          onReset={resetDraftFilters}
          open={isFilterOpen}
        />
        <SuccessFeedbackDialog
          bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
          onClose={closeSaveSuccessDialog}
          open={isSaveSuccessOpen}
          title={translate(
            `transaction.saveResult.${activeSaveResult ?? "created"}.title`,
          )}
        />
        <ListBatchDeleteControls
          batchDelete={batchDelete}
          unit={translate("transaction.batchDelete.unit")}
        />
      </Stack>
    </Box>
  );
}
