"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { KuraItemIcon } from "atoms/icons";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import type { StatisticsRankingKind } from "types/statistics";
import { formatTransactionCountLabel } from "utils/statisticsLabels";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { pillSegmentTabsSx } from "molecules/ui/segmentTabsStyles";
import { designTokens } from "theme/theme";
import type { StatisticsRankItem } from "types/statistics";
import { formatAmount } from "utils/accounts";
import { calculateSharePercent } from "utils/statistics";

type StatisticsRankingCardProps = {
  categoryRanking: readonly StatisticsRankItem[];
  currency: string;
  /** 当前排行没有数据时显示的说明。 */
  emptyDescription: string;
  /** 点一项进入明细（#1337）。 */
  itemHref: (kind: StatisticsRankingKind, itemId: string) => string;
  kind: StatisticsRankingKind;
  merchantRanking: readonly StatisticsRankItem[];
  onKindChange: (kind: StatisticsRankingKind) => void;
  /** 商家排行的占比分母（当前方向的合计）。 */
  total: string;
};

const rankingKinds = [
  "category",
  "merchant",
] as const satisfies readonly StatisticsRankingKind[];
const rankingTabItems = rankingKinds.map((kind) => ({
  label: translate(`statistics.page.rankingTabs.${kind}`),
  value: kind,
}));

/** 分类 / 商家排行：可切换，每行显示图标、笔数、占比条、金额与百分比。 */
export function StatisticsRankingCard({
  categoryRanking,
  currency,
  emptyDescription,
  itemHref,
  kind,
  merchantRanking,
  onKindChange,
  total,
}: StatisticsRankingCardProps) {
  const items = kind === "category" ? categoryRanking : merchantRanking;
  // 分类按明细统计，合计可能和收支合计不同，所以分类占比以分类合计为分母，与环形图一致。
  const shareTotal =
    kind === "category"
      ? categoryRanking.reduce((sum, item) => sum + Number(item.amount), 0)
      : Number(total);

  return (
    <Stack spacing={1.5}>
      <SegmentTabs
        ariaLabel={translate("statistics.page.rankingTabsLabel")}
        items={rankingTabItems}
        onChange={(value) => onKindChange(value as StatisticsRankingKind)}
        sx={pillSegmentTabsSx}
        value={kind}
      />
      <SectionCard sx={cardSx}>
        {items.length === 0 ? (
          <Typography
            sx={{ ...metaSx, fontSize: 14, py: 2, textAlign: "center" }}
          >
            {emptyDescription}
          </Typography>
        ) : null}
        <Stack component="ol" sx={listSx}>
          {items.map((item) => {
            const percent = calculateSharePercent(
              Number(item.amount),
              shareTotal,
            );

            return (
              <Box component="li" key={item.id} sx={rowSx}>
                <NavigationFeedbackLink
                  href={itemHref(kind, item.id)}
                  sx={rowLinkSx}
                >
                  {kind === "category" ? (
                    <Box aria-hidden sx={categoryIconSx}>
                      <KuraItemIcon name={item.iconName} />
                    </Box>
                  ) : (
                    <EntityAvatar
                      iconUrl={item.iconUrl}
                      kind="merchant"
                      name={item.name}
                      size={40}
                      toneKey={item.id}
                    />
                  )}
                  <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "baseline" }}
                    >
                      <Typography noWrap sx={nameSx}>
                        {item.parentName
                          ? `${item.parentName} / ${item.name}`
                          : item.name}
                      </Typography>
                      <Typography sx={amountSx}>
                        {formatAmount(item.amount, currency)}
                      </Typography>
                    </Stack>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center" }}
                    >
                      <Typography sx={metaSx}>
                        {formatTransactionCountLabel(item.transactionCount)}
                      </Typography>
                      <Box
                        aria-label={`${item.name} ${percent}%`}
                        aria-valuemax={100}
                        aria-valuemin={0}
                        aria-valuenow={percent}
                        role="progressbar"
                        sx={progressTrackSx}
                      >
                        <Box sx={{ ...progressBarSx, width: `${percent}%` }} />
                      </Box>
                      <Typography
                        sx={{ ...metaSx, minWidth: 34, textAlign: "right" }}
                      >
                        {percent}%
                      </Typography>
                    </Stack>
                  </Stack>
                  <ChevronRightRoundedIcon aria-hidden sx={chevronSx} />
                </NavigationFeedbackLink>
              </Box>
            );
          })}
        </Stack>
      </SectionCard>
    </Stack>
  );
}

const cardSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  py: 1,
};

const listSx = {
  listStyle: "none",
  m: 0,
  p: 0,
};

const rowSx = {
  borderTop: "1px solid var(--user-theme-card-border)",
  "&:first-of-type": { borderTop: 0 },
};

const rowLinkSx = {
  alignItems: "center",
  color: "inherit",
  display: "flex",
  gap: 1.5,
  justifyContent: "flex-start",
  py: 1.5,
  textAlign: "left",
  width: "100%",
};

const chevronSx = {
  color: "var(--user-theme-secondary-text)",
  flexShrink: 0,
  fontSize: 20,
  mr: -0.5,
};

const categoryIconSx = {
  alignItems: "center",
  display: "inline-flex",
  flexShrink: 0,
  fontSize: 32,
  height: 40,
  justifyContent: "center",
  width: 40,
};

const nameSx = {
  color: "var(--user-theme-balance-text)",
  flex: 1,
  fontSize: 15,
  fontWeight: 800,
  minWidth: 0,
};

const amountSx = {
  color: "var(--user-theme-balance-text)",
  flexShrink: 0,
  fontSize: 15,
  fontWeight: 900,
};

const metaSx = {
  color: "var(--user-theme-secondary-text)",
  flexShrink: 0,
  fontSize: 12,
};

const progressTrackSx = {
  backgroundColor: "var(--user-theme-bottom-nav-active-bg)",
  borderRadius: `${designTokens.radius.full}px`,
  flex: 1,
  height: 6,
  overflow: "hidden",
};

const progressBarSx = {
  backgroundColor:
    "color-mix(in srgb, var(--user-theme-action-text) 75%, var(--user-theme-card-bg))",
  borderRadius: `${designTokens.radius.full}px`,
  height: "100%",
};
