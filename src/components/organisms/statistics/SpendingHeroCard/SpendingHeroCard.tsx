"use client";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { SectionCard } from "molecules/ui/SectionCard";
import {
  StatisticsMetricRow,
  type StatisticsMetric,
} from "organisms/statistics/StatisticsMetricRow/StatisticsMetricRow";
import {
  statisticsCardTitleSx,
  statisticsTotalAmountSx,
} from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";

/** 名称下方的小标签；有 href 时点了进那一页（如小分类的「大分类 ›」）。 */
export type SpendingHeroTag = { href?: string; id: string; label: string };

type SpendingHeroCardProps = {
  /** 大字金额（已带币种）。 */
  amount: string;
  amountColor: string;
  /** 能编辑时，右上角铅笔进编辑页。 */
  editHref?: string;
  /** 进编辑页时替换当前历史（编辑完回到详情页时历史里不留两份详情页）。 */
  editReplace?: boolean;
  /** 名称左边的头像 / 图标（56px）。 */
  leading: ReactNode;
  metrics: readonly StatisticsMetric[];
  missingRateCount?: number;
  name: string;
  tags?: readonly SpendingHeroTag[];
  /** 大字金额上方的标题（累计支出 / 当前余额等）。 */
  totalLabel: string;
};

/**
 * 消费详情页的首卡（#1502 商家、#1528 分类 / 账户）：头像、名称、小标签，
 * 大字金额与下方三格小指标，右上角铅笔编辑。
 */
export function SpendingHeroCard({
  amount,
  amountColor,
  editHref,
  editReplace = false,
  leading,
  metrics,
  missingRateCount = 0,
  name,
  tags = [],
  totalLabel,
}: SpendingHeroCardProps) {
  return (
    <SectionCard sx={cardSx}>
      {editHref ? (
        <IconButton
          aria-label={spendingDetailMessages.edit(name)}
          component={Link}
          href={editHref}
          replace={editReplace}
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
        {leading}
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography component="h1" sx={nameSx}>
            {name}
          </Typography>
          {tags.length > 0 ? (
            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
              {tags.map((tag) =>
                tag.href ? (
                  <NavigationFeedbackLink
                    href={tag.href}
                    key={tag.id}
                    sx={tagChipSx}
                  >
                    {`${tag.label} ›`}
                  </NavigationFeedbackLink>
                ) : (
                  <Box component="span" key={tag.id} sx={tagChipSx}>
                    {tag.label}
                  </Box>
                ),
              )}
            </Stack>
          ) : null}
        </Stack>
      </Stack>

      <Typography component="h2" sx={{ ...statisticsCardTitleSx, mt: 2.5 }}>
        {totalLabel}
      </Typography>
      <Typography
        component="p"
        sx={{ ...statisticsTotalAmountSx, color: amountColor }}
      >
        {amount}
      </Typography>
      <MissingExchangeRateNote
        marginTop={0.5}
        missingRateCount={missingRateCount}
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
  textDecoration: "none",
};
