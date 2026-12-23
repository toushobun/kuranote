"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { routePaths } from "config/paths";
import {
  transactionBatchDeleteMessages,
  transactionSaveResultMessages,
} from "config/transactionMessages";
import { EmptyState } from "molecules/ui/EmptyState";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { ListSelectionDeleteBar } from "organisms/listSelection/ListSelectionDeleteBar";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { ListSelectionContext } from "organisms/listSelection/useListSelection";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { useTransactionListViewState } from "organisms/transactions/TransactionMonthList/useTransactionListViewState";
import { PendingUploadBanner } from "organisms/transactions/TransactionSaveQueue/PendingUploadBanner";
import { usePendingTransactionOverlay } from "organisms/transactions/TransactionSaveQueue/usePendingTransactionOverlay";
import { useClearQueryParam } from "templates/useClearQueryParam";
import { designTokens } from "theme/theme";
import {
  emptyTransactionFilterOptions,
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
import { TransactionsPageHeader } from "./TransactionsPageHeader/TransactionsPageHeader";
import { TransactionsSkeleton } from "./TransactionsSkeleton";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "./transactionsPageLayout";
import { useTransactionBatchDelete } from "./useTransactionBatchDelete";
import { useTransactions } from "./useTransactions";

export type TransactionSaveResult = "created" | "deleted" | "updated";

type TransactionsTemplateProps = {
  /** 多选后批量删除（#1327）。不传时不显示「选择」。 */
  deleteTransactionsAction?: TransactionBatchVoidAction;
  errorMessage: string | null;
  filterOptions?: TransactionFilterOptions;
  /** 网址里带的筛选（#1279）。 */
  initialFilters?: TransactionFilters;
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
  isLoading = false,
  loadFilteredGroupItemsAction,
  loadFilteredGroupsAction,
  loadGroupItemsAction,
  loadGroupViewAction,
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
  const pendingOverlay = usePendingTransactionOverlay();

  const {
    activeFilterChips,
    appliedFilterKey,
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
    router.push(routePaths.transactionsSearch);
  }

  const saveSuccessDialogText =
    transactionSaveResultMessages[activeSaveResult ?? "created"];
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
              unit={transactionBatchDeleteMessages.unit}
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
                重新读取
              </Button>
            }
            description={errorMessage}
            title="明细读取失败"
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
            {showFilterEmptyState ? (
              <EmptyState title={transactionFilterMessages.noResults} />
            ) : (
              <ListSelectionContext.Provider
                value={batchDelete.enabled ? selection : null}
              >
                <TransactionMonthList
                  key={`${viewVersion}:${groupView.groupBy}:${appliedFilterKey}:${groupView.groups
                    .map((group) => group.id)
                    .join("|")}`}
                  loadGroupItemsAction={loadGroupItems}
                  loadMoreGroupsAction={loadMoreGroups}
                  pendingOverlay={
                    hasActiveDisplaySettings ? undefined : pendingOverlay
                  }
                  timeGroupView={groupView}
                />
              </ListSelectionContext.Provider>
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
          title={saveSuccessDialogText.title}
        />
        <SuccessFeedbackDialog
          bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
          description={batchDelete.feedback?.description}
          onClose={batchDelete.closeFeedback}
          open={batchDelete.feedback !== null}
          title={batchDelete.feedback?.title ?? ""}
        />
        {selection.active ? (
          <ListSelectionDeleteBar
            count={selection.selectedIds.length}
            onDelete={() => void batchDelete.requestDelete()}
            unit={transactionBatchDeleteMessages.unit}
          />
        ) : null}
      </Stack>
    </Box>
  );
}
