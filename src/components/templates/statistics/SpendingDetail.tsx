"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { transactionBatchDeleteMessages } from "config/transactionMessages";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { SectionCard } from "molecules/ui/SectionCard";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
import { MonthlySpendingChart } from "organisms/statistics/MonthlySpendingChart/MonthlySpendingChart";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { usePendingTransactionOverlay } from "organisms/transactions/TransactionSaveQueue/usePendingTransactionOverlay";
import { TransactionsSkeleton } from "templates/transactions/TransactionsSkeleton";
import { TransactionsStickyHeader } from "templates/transactions/TransactionsStickyHeader";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";
import { useTransactionBatchDelete } from "templates/transactions/useTransactionBatchDelete";
import { designTokens } from "theme/theme";
import type {
  SpendingSummary,
  TransactionBatchVoidAction,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";
import {
  getLatestActiveMonthIndex,
  getSpendingFlow,
} from "utils/spendingSummary";

export type SpendingDetailTemplateProps = {
  backHref: string;
  deleteTransactionsAction?: TransactionBatchVoidAction;
  /** 首卡（头像、名称、大字金额等，各详情页自己组装）。 */
  hero: ReactNode;
  loadGroupItemsAction: (
    groupKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadMoreGroupsAction: (offset: number) => Promise<TransactionGroupPage>;
  loadSummaryAction: (year: number) => Promise<SpendingSummary>;
  /** 柱状图下方的分类 / 商家排行（大分类、账户详情页）。 */
  ranking?: ReactNode;
  summary: SpendingSummary;
  timeGroupView: TransactionTimeGroupViewData;
};

/**
 * 消费详情页（#1502 商家、#1528 分类 / 账户）：首卡、每月柱状图、排行、按月分组的明细。
 */
export function SpendingDetailTemplate({
  backHref,
  deleteTransactionsAction,
  hero,
  loadGroupItemsAction,
  loadMoreGroupsAction,
  loadSummaryAction,
  ranking,
  summary: initialSummary,
  timeGroupView,
}: SpendingDetailTemplateProps) {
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
  const flow = getSpendingFlow(summary);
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

  const openMonth = useCallback(
    (monthIndex: number) => {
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
        <SpendingDetailHeader backHref={backHref} />

        {hero}

        {summary.years.length > 0 ? (
          <MonthlySpendingChart
            flow={flow}
            loading={isYearLoading}
            onChangeYear={changeYear}
            onOpenMonth={openMonth}
            onSelectMonth={setSelectedMonthIndex}
            selectedMonthIndex={selectedMonthIndex}
            summary={summary}
          />
        ) : null}

        {ranking}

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
export function SpendingDetailHeader({ backHref }: { backHref: string }) {
  return (
    <TransactionsStickyHeader>
      <Stack direction="row" sx={{ alignItems: "center", minHeight: 40 }}>
        <PageBackButton
          aria-label={spendingDetailMessages.back}
          href={backHref}
        />
      </Stack>
    </TransactionsStickyHeader>
  );
}

/**
 * 详情页的加载骨架：返回按钮直接显示，只有资料、合计、图表与明细画成骨架。
 * 商家 / 账户头像是圆形，分类图标是圆角方块。
 */
export function SpendingDetailSkeleton({
  avatarVariant = "circular",
  backHref,
}: {
  avatarVariant?: "circular" | "rounded";
  backHref: string;
}) {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label="页面数据加载中"
        data-page-background="transactions"
        role="status"
        sx={transactionPageFrameSx}
      >
        <Stack spacing={2.2} sx={transactionPageContentSx}>
          <SpendingDetailHeader backHref={backHref} />
          <SectionCard sx={cardSx}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Skeleton height={56} variant={avatarVariant} width={56} />
              <Stack spacing={0.5} sx={{ flex: 1 }}>
                <Skeleton height={30} width="55%" />
                <Skeleton height={22} width="25%" />
              </Stack>
            </Stack>
            <Skeleton height={24} sx={{ mt: 2.5 }} width="30%" />
            <Skeleton height={48} width="60%" />
            <Skeleton height={52} sx={{ mt: 2 }} variant="rounded" />
          </SectionCard>
          <SectionCard sx={cardSx}>
            <Skeleton height={28} width="35%" />
            <Skeleton height={172} sx={{ mt: 4 }} variant="rounded" />
          </SectionCard>
          <TransactionsSkeleton />
        </Stack>
      </Box>
    </LoadingFade>
  );
}

const cardSx = { borderRadius: `${designTokens.radius.xl}px` };
