"use client";

import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { routePaths } from "config/paths";
import { listSelectionMessages } from "config/listSelectionMessages";
import {
  transactionBatchDeleteMessages,
  transactionPageMessages,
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
        {selection.active ? (
          <ListSelectionHeader
            selection={selection}
            unit={transactionBatchDeleteMessages.unit}
          />
        ) : (
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography component="h1" sx={{ fontSize: 24, fontWeight: 900 }}>
              {transactionPageMessages.title}
            </Typography>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              {canSelect ? (
                <Button
                  onClick={() => selection.enter()}
                  sx={headerTextActionSx}
                >
                  {listSelectionMessages.enter}
                </Button>
              ) : null}
              <IconButton
                aria-label="搜索"
                onClick={openSearchPage}
                sx={headerActionSx}
              >
                <SearchRoundedIcon />
              </IconButton>
              <IconButton
                aria-label="筛选"
                onClick={openFilterDialog}
                sx={headerActionSx}
              >
                <Badge
                  color="warning"
                  invisible={!hasActiveDisplaySettings}
                  overlap="circular"
                  variant="dot"
                >
                  <FilterAltOutlinedIcon />
                </Badge>
              </IconButton>
            </Stack>
          </Stack>
        )}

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

const headerTextActionSx = {
  fontSize: 16,
  fontWeight: 900,
  minWidth: 0,
  px: 1,
};

const headerActionSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-badge-bg)",
    },
  },
  color: "text.primary",
  height: 40,
  p: 0,
  transition: "background-color 120ms ease, transform 120ms ease",
  width: 40,
  "&:active": {
    bgcolor: "var(--user-theme-field-card-selected-bg)",
    transform: "translateY(1px)",
  },
};
