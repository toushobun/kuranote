"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { translate } from "i18n/translate";
import { AmountBarChart } from "molecules/ui/AmountBarChart/AmountBarChart";
import { SectionCard } from "molecules/ui/SectionCard";
import { statisticsCardTitleSx } from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";
import type { SpendingSummary } from "types/transactions";
import type { SpendingFlow } from "utils/spendingSummary";

type MonthlySpendingChartProps = {
  flow: SpendingFlow;
  /** 切换年份读取中：柱子换成骨架。 */
  loading?: boolean;
  onChangeYear: (year: number) => void;
  /** 再点一次同一个月：让下方明细跳到那个月。 */
  onOpenMonth: (monthIndex: number) => void;
  /** 点一个月：选中并显示金额。 */
  onSelectMonth: (monthIndex: number) => void;
  selectedMonthIndex: number;
  summary: Pick<SpendingSummary, "currency" | "months" | "year" | "years">;
};

/**
 * 商家 / 分类 / 账户每月收支柱状图：‹ 年份 › 切换。点有记录的月份加深并显示金额，
 * 提示再点一次；再点同一个月让下方明细跳到那个月。
 */
export function MonthlySpendingChart({
  flow,
  loading = false,
  onChangeYear,
  onOpenMonth,
  onSelectMonth,
  selectedMonthIndex,
  summary,
}: MonthlySpendingChartProps) {
  const title = translate(`spendingDetail.monthlyTitles.${flow}`);
  // years 从新到旧。
  const yearIndex = summary.years.indexOf(summary.year);
  const olderYear = yearIndex >= 0 ? summary.years[yearIndex + 1] : undefined;
  const newerYear = yearIndex > 0 ? summary.years[yearIndex - 1] : undefined;
  // 点过一下、等第二下的月份（换年份后失效）。
  const [tapped, setTapped] = useState<{ index: number; year: number } | null>(
    null,
  );
  const tappedIndex =
    tapped?.year === summary.year && tapped.index === selectedMonthIndex
      ? tapped.index
      : null;

  const tapMonth = (index: number) => {
    if (!(summary.months[index]?.transactionCount > 0)) return;
    if (index === tappedIndex) {
      setTapped(null);
      onOpenMonth(index);
      return;
    }
    setTapped({ index, year: summary.year });
    onSelectMonth(index);
  };

  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography component="h2" sx={statisticsCardTitleSx}>
          {title}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "center" }}>
          <IconButton
            aria-label={translate("spendingDetail.previousYear")}
            disabled={loading || olderYear === undefined}
            onClick={() => olderYear !== undefined && onChangeYear(olderYear)}
            size="small"
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
          <Typography sx={yearSx}>
            {translate("spendingDetail.yearLabel", {
              year: String(summary.year),
            })}
          </Typography>
          <IconButton
            aria-label={translate("spendingDetail.nextYear")}
            disabled={loading || newerYear === undefined}
            onClick={() => newerYear !== undefined && onChangeYear(newerYear)}
            size="small"
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>
      {loading ? (
        <Skeleton
          aria-hidden
          height={chartHeight + 22}
          sx={{ mt: 4 }}
          variant="rounded"
        />
      ) : (
        <AmountBarChart
          ariaLabel={`${translate("spendingDetail.yearLabel", { year: String(summary.year) })}${title}`}
          barGap={6}
          barMaxWidth={16}
          bars={summary.months.map((month, index) => ({
            amount: Number(month[flow]),
            label: String(index + 1),
            name: translate("spendingDetail.monthLabel", {
              month: String(index + 1),
            }),
          }))}
          currency={summary.currency}
          height={chartHeight}
          highlightIndex={selectedMonthIndex}
          onSelectBar={tapMonth}
        />
      )}
      <Typography aria-live="polite" sx={hintSx}>
        {tappedIndex === null || loading
          ? null
          : translate("spendingDetail.monthDetailHint")}
      </Typography>
    </SectionCard>
  );
}

const chartHeight = 150;

// 提示行一直占位，出现 / 消失时下面的内容不跳动。
const hintSx = {
  color: "text.secondary",
  fontSize: 12,
  lineHeight: "18px",
  minHeight: 18,
  mt: 0.75,
  textAlign: "center",
} as const;

const yearSx = {
  fontSize: 15,
  fontWeight: 800,
  minWidth: 56,
  textAlign: "center",
};
