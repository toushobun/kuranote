"use client";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantDetailMessages } from "config/merchantText";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { SectionCard } from "molecules/ui/SectionCard";
import { StatisticsMetricRow } from "organisms/statistics/StatisticsMetricRow/StatisticsMetricRow";
import {
  statisticsCardTitleSx,
  statisticsTotalAmountSx,
} from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";
import { transactionFlowColors } from "theme/transactionColors";
import type { Merchant } from "types/merchants";
import type { MerchantSpendingSummary } from "types/transactions";
import { formatAmount } from "utils/accounts";
import {
  formatMerchantLatestDate,
  getMerchantMonthlyAverage,
  type MerchantSpendingFlow,
} from "utils/merchantSpending";

type MerchantSpendingHeroCardProps = {
  /** 能编辑商家时，右上角显示铅笔进编辑页。 */
  editHref?: string;
  flow: MerchantSpendingFlow;
  merchant: Pick<Merchant, "display_name" | "icon_url" | "id" | "tags">;
  summary: MerchantSpendingSummary;
};

/** 商家消费详情页的首卡：头像、名称、分类，累计金额与笔数 / 月均 / 最近一次。 */
export function MerchantSpendingHeroCard({
  editHref,
  flow,
  merchant,
  summary,
}: MerchantSpendingHeroCardProps) {
  const monthlyAverage = getMerchantMonthlyAverage(summary, flow);
  const metrics = [
    {
      label: merchantDetailMessages.countLabel,
      value: merchantDetailMessages.countValue(summary.transactionCount),
    },
    {
      label: merchantDetailMessages.monthlyAverageLabel,
      value:
        monthlyAverage === null
          ? "—"
          : formatAmount(monthlyAverage, summary.currency),
    },
    {
      label: merchantDetailMessages.latestLabel,
      value: summary.latestTransactionAt
        ? formatMerchantLatestDate(summary.latestTransactionAt)
        : "—",
    },
  ];

  return (
    <SectionCard sx={cardSx}>
      {editHref ? (
        <IconButton
          aria-label={merchantDetailMessages.edit(merchant.display_name)}
          component={Link}
          href={editHref}
          sx={editButtonSx}
        >
          <EditOutlinedIcon />
        </IconButton>
      ) : null}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", pr: editHref ? 5 : 0 }}
      >
        <EntityAvatar
          iconUrl={merchant.icon_url}
          kind="merchant"
          name={merchant.display_name}
          size={56}
          toneKey={merchant.id}
        />
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography component="h1" sx={nameSx}>
            {merchant.display_name}
          </Typography>
          {merchant.tags.length > 0 ? (
            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
              {merchant.tags.map((tag) => (
                <Box component="span" key={tag.id} sx={tagChipSx}>
                  {tag.name}
                </Box>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Stack>

      <Typography component="h2" sx={{ ...statisticsCardTitleSx, mt: 2.5 }}>
        {merchantDetailMessages.totalLabels[flow]}
      </Typography>
      <Typography
        component="p"
        sx={{
          ...statisticsTotalAmountSx,
          color: transactionFlowColors[flow].text,
        }}
      >
        {formatAmount(summary[flow], summary.currency)}
      </Typography>
      <MissingExchangeRateNote
        marginTop={0.5}
        missingRateCount={summary.missingRateCount}
      />

      <StatisticsMetricRow metrics={metrics} />
    </SectionCard>
  );
}

const cardSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  position: "relative",
};

const editButtonSx = {
  color: "var(--user-theme-secondary-text)",
  position: "absolute",
  right: 12,
  top: 12,
};

const nameSx = {
  fontSize: 22,
  fontWeight: 900,
  lineHeight: 1.2,
  overflowWrap: "anywhere",
};

const tagChipSx = {
  backgroundColor: "var(--user-theme-tx-summary-bg)",
  borderRadius: `${designTokens.radius.full}px`,
  color: "var(--user-theme-balance-text)",
  fontSize: 12,
  fontWeight: 800,
  px: 1.25,
  py: 0.25,
};
