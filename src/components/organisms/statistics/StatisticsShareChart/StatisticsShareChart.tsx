import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { statisticsPageMessages } from "config/statisticsMessages";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import type { StatisticsShareSlice } from "utils/statistics";

type StatisticsShareChartProps = {
  centerLabel: string;
  currency: string;
  /** 点图例进入该分类的明细（#1337）；「其他」不能点。 */
  sliceHref: (slice: StatisticsShareSlice) => string;
  slices: readonly StatisticsShareSlice[];
  total: string;
};

/** 主题色由深到浅；「其他」用浅灰。 */
const sliceMixPercents = [100, 78, 60, 44, 30, 20];
const otherSliceColor =
  "color-mix(in srgb, var(--user-theme-bottom-nav-inactive) 40%, var(--user-theme-card-bg))";
/** 扇区占比达到这个百分比才在环上写数字，太窄的写不下。 */
const minLabeledPercent = 7;
const ringRadius = 46;
const ringWidth = 22;

function getShareSliceColor(slice: StatisticsShareSlice, index: number) {
  if (slice.isOther) return otherSliceColor;

  const mixPercent =
    sliceMixPercents[Math.min(index, sliceMixPercents.length - 1)];

  return `color-mix(in srgb, var(--user-theme-stat-value-1) ${mixPercent}%, var(--user-theme-card-bg))`;
}

/** 分类占比环形图：环中间写合计，右侧图例列出名称与百分比。 */
export function StatisticsShareChart({
  centerLabel,
  currency,
  sliceHref,
  slices,
  total,
}: StatisticsShareChartProps) {
  const sliceTotal = slices.reduce((sum, slice) => sum + slice.amount, 0);
  const lengths = slices.map((slice) =>
    sliceTotal > 0 ? (slice.amount / sliceTotal) * 100 : 0,
  );
  const arcs = slices.map((slice, index) => ({
    color: getShareSliceColor(slice, index),
    length: lengths[index],
    // 前面各扇区长度之和
    offset: lengths.slice(0, index).reduce((sum, length) => sum + length, 0),
  }));

  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Typography component="h2" sx={titleSx}>
        {statisticsPageMessages.shareTitle}
      </Typography>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center", mt: 2 }}>
        <Box sx={donutSx}>
          <Box aria-hidden component="svg" sx={svgSx} viewBox="0 0 120 120">
            {arcs.map((arc, index) => (
              <circle
                cx="60"
                cy="60"
                fill="none"
                key={slices[index].id}
                pathLength={100}
                r={ringRadius}
                strokeDasharray={`${arc.length} ${100 - arc.length}`}
                strokeDashoffset={-arc.offset}
                strokeWidth={ringWidth}
                style={{ stroke: arc.color }}
                transform="rotate(-90 60 60)"
              />
            ))}
            {arcs.map((arc, index) => {
              const percent = slices[index].percent;

              if (percent < minLabeledPercent) return null;

              const angle =
                ((arc.offset + arc.length / 2) / 100) * 2 * Math.PI -
                Math.PI / 2;

              return (
                <text
                  dominantBaseline="central"
                  fontSize="8.5"
                  fontWeight="800"
                  key={`${slices[index].id}-label`}
                  style={{ fill: sliceLabelColor(index, slices[index]) }}
                  textAnchor="middle"
                  x={60 + ringRadius * Math.cos(angle)}
                  y={60 + ringRadius * Math.sin(angle)}
                >
                  {percent}%
                </text>
              );
            })}
          </Box>
          <Stack sx={centerSx}>
            <Typography sx={centerLabelSx}>{centerLabel}</Typography>
            <Typography sx={centerAmountSx}>
              {formatAmount(total, currency)}
            </Typography>
          </Stack>
        </Box>
        <Stack component="ul" spacing={1} sx={legendSx}>
          {slices.map((slice, index) => {
            const content = (
              <>
                <Box
                  aria-hidden
                  sx={{
                    ...legendDotSx,
                    backgroundColor: getShareSliceColor(slice, index),
                  }}
                />
                <Typography noWrap sx={legendNameSx}>
                  {slice.name}
                </Typography>
                <Typography sx={legendPercentSx}>{slice.percent}%</Typography>
              </>
            );
            return (
              <Box component="li" key={slice.id} sx={{ minWidth: 0 }}>
                {slice.isOther ? (
                  <Stack direction="row" spacing={1} sx={legendItemSx}>
                    {content}
                  </Stack>
                ) : (
                  <NavigationFeedbackLink
                    href={sliceHref(slice)}
                    sx={legendLinkSx}
                  >
                    {content}
                  </NavigationFeedbackLink>
                )}
              </Box>
            );
          })}
        </Stack>
      </Stack>
    </SectionCard>
  );
}

/** 深色扇区上用卡片底色写字，浅色扇区用正文色。 */
function sliceLabelColor(index: number, slice: StatisticsShareSlice) {
  return !slice.isOther && index < 2
    ? "var(--user-theme-card-bg)"
    : "var(--user-theme-balance-text)";
}

const titleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 17,
  fontWeight: 900,
};

const donutSx = {
  flexShrink: 0,
  height: 150,
  position: "relative",
  width: 150,
};

const svgSx = {
  display: "block",
  height: "100%",
  width: "100%",
};

const centerSx = {
  alignItems: "center",
  inset: 0,
  justifyContent: "center",
  position: "absolute",
};

const centerLabelSx = {
  color: "var(--user-theme-secondary-text)",
  fontSize: 11,
  fontWeight: 700,
};

const centerAmountSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 13,
  fontWeight: 900,
  maxWidth: 80,
  overflowWrap: "anywhere",
  textAlign: "center",
};

const legendSx = {
  flex: 1,
  listStyle: "none",
  m: 0,
  minWidth: 0,
  p: 0,
};

const legendItemSx = {
  alignItems: "center",
  minWidth: 0,
};

const legendLinkSx = {
  ...legendItemSx,
  color: "inherit",
  display: "flex",
  gap: 1,
  justifyContent: "flex-start",
  textAlign: "left",
  width: "100%",
};

const legendDotSx = {
  borderRadius: "50%",
  flexShrink: 0,
  height: 10,
  width: 10,
};

const legendNameSx = {
  color: "var(--user-theme-balance-text)",
  flex: 1,
  fontSize: 14,
  fontWeight: 700,
  minWidth: 0,
};

const legendPercentSx = {
  color: "var(--user-theme-secondary-text)",
  flexShrink: 0,
  fontSize: 14,
  fontWeight: 700,
};
