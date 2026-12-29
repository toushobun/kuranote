"use client";

import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import { merchantDetailMessages } from "config/merchantText";
import { merchantDetailHref, merchantEditHref, routePaths } from "config/paths";
import { transactionBatchDeleteMessages } from "config/transactionMessages";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
import { MerchantMonthlySpendingChart } from "organisms/merchants/MerchantMonthlySpendingChart/MerchantMonthlySpendingChart";
import { MerchantSpendingHeroCard } from "organisms/merchants/MerchantSpendingHeroCard/MerchantSpendingHeroCard";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { usePendingTransactionOverlay } from "organisms/transactions/TransactionSaveQueue/usePendingTransactionOverlay";
import { TransactionsStickyHeader } from "templates/transactions/TransactionsStickyHeader";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";
import { useTransactionBatchDelete } from "templates/transactions/useTransactionBatchDelete";
import type { Merchant } from "types/merchants";
import type {
  MerchantSpendingSummary,
  TransactionBatchVoidAction,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";
import {
  getLatestActiveMonthIndex,
  getMerchantSpendingFlow,
} from "utils/merchantSpending";

export type MerchantDetailTemplateProps = {
  backHref: string;
  canManageMerchants: boolean;
  deleteTransactionsAction?: TransactionBatchVoidAction;
  loadGroupItemsAction: (
    groupKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadMoreGroupsAction: (offset: number) => Promise<TransactionGroupPage>;
  loadSummaryAction: (year: number) => Promise<MerchantSpendingSummary>;
  merchant: Pick<Merchant, "display_name" | "icon_url" | "id" | "tags">;
  summary: MerchantSpendingSummary;
  timeGroupView: TransactionTimeGroupViewData;
};

/** 商家消费详情页（#1502）：累计、每月柱状图、按月分组的明细。 */
export function MerchantDetailTemplate({
  backHref,
  canManageMerchants,
  deleteTransactionsAction,
  loadGroupItemsAction,
  loadMoreGroupsAction,
  loadSummaryAction,
  merchant,
  summary: initialSummary,
  timeGroupView,
}: MerchantDetailTemplateProps) {
  const router = useRouter();
  // 记录增删后服务器给的新汇总直接换上（年份回到默认）。
  const [syncedSummary, setSyncedSummary] = useState(initialSummary);
  const [summary, setSummary] = useState(initialSummary);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(() =>
    getLatestActiveMonthIndex(initialSummary.months),
  );
  if (syncedSummary !== initialSummary) {
    setSyncedSummary(initialSummary);
    setSummary(initialSummary);
    setSelectedMonthIndex(getLatestActiveMonthIndex(initialSummary.months));
  }
  const [focusRequest, setFocusRequest] = useState<{
    groupKey: string;
    id: number;
  } | null>(null);
  const focusIdRef = useRef(0);
  const [isYearLoading, runYearTask] = useBackgroundTask();
  const flow = getMerchantSpendingFlow(summary);
  const batchDelete = useTransactionBatchDelete({
    deleteAction: deleteTransactionsAction,
    onDeleted: () => router.refresh(),
  });
  // 改过还没上传完的记录先显示改后的内容和上传状态（新增的记录等上传后由服务器读出）。
  const pendingOverlay = usePendingTransactionOverlay({
    includeAddedRows: false,
  });

  const changeYear = useCallback(
    (year: number) => {
      void runYearTask(async () => {
        try {
          const next = await loadSummaryAction(year);
          setSummary(next);
          setSelectedMonthIndex(getLatestActiveMonthIndex(next.months));
        } catch {
          // 读取失败时保持原来的年份。
        }
      });
    },
    [loadSummaryAction, runYearTask],
  );

  const selectMonth = useCallback(
    (monthIndex: number) => {
      setSelectedMonthIndex(monthIndex);
      focusIdRef.current += 1;
      setFocusRequest({
        groupKey: summary.months[monthIndex].key,
        id: focusIdRef.current,
      });
    },
    [summary.months],
  );

  return (
    <Box data-page-background="transactions" sx={transactionPageFrameSx}>
      <Stack spacing={2.2} sx={transactionPageContentSx}>
        <MerchantDetailHeader backHref={backHref} />

        <MerchantSpendingHeroCard
          editHref={
            canManageMerchants
              ? merchantEditHref(
                  merchant.id,
                  // 编辑页返回 / 保存后回到详情页，详情页的「返回」仍回原来的地方。
                  merchantDetailHref(
                    merchant.id,
                    backHref === routePaths.merchants ? null : backHref,
                  ),
                )
              : undefined
          }
          flow={flow}
          merchant={merchant}
          summary={summary}
        />

        {summary.years.length > 0 ? (
          <MerchantMonthlySpendingChart
            flow={flow}
            loading={isYearLoading}
            onChangeYear={changeYear}
            onSelectMonth={selectMonth}
            selectedMonthIndex={selectedMonthIndex}
            summary={summary}
          />
        ) : null}

        <ListBatchDeleteScope batchDelete={batchDelete} selectable={false}>
          <TransactionMonthList
            focusRequest={focusRequest}
            loadGroupItemsAction={loadGroupItemsAction}
            loadMoreGroupsAction={loadMoreGroupsAction}
            pendingOverlay={pendingOverlay}
            timeGroupView={timeGroupView}
          />
        </ListBatchDeleteScope>
      </Stack>
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={transactionBatchDeleteMessages.unit}
      />
    </Box>
  );
}

/** 页顶吸顶的返回按钮（页面与加载骨架共用）。 */
export function MerchantDetailHeader({ backHref }: { backHref: string }) {
  return (
    <TransactionsStickyHeader>
      <Stack direction="row" sx={{ alignItems: "center", minHeight: 40 }}>
        <PageBackButton
          aria-label={merchantDetailMessages.back}
          href={backHref}
        />
      </Stack>
    </TransactionsStickyHeader>
  );
}
