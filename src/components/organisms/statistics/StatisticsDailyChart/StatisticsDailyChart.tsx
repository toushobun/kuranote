import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { formatDailyTrendAriaLabel } from "config/statisticsMessages";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import {
  buildDailyChartAxis,
  findPeakDayIndex,
  formatCompactAxisAmount,
} from "utils/statistics";

type StatisticsDailyChartProps = {
  currency: string;
  /** 当月每天的合计，下标 0 是 1 日。 */
  dailyAmounts: readonly string[];
  /** 已经过去的天数；之后的日子显示为浅灰占位。 */
  elapsedDayCount: number;
  title: string;
};

/** 横轴下方标出日期的日子（再加上月末）。 */
const labeledDays = new Set([1, 5, 10, 15, 20, 25]);

/** 每日收支柱状图：最多的一天加深并标出金额，还没到的日子显示浅灰占位。 */
export function StatisticsDailyChart({
  currency,
  dailyAmounts,
  elapsedDayCount,
  title,
}: StatisticsDailyChartProps) {
  const amounts = dailyAmounts.map(Number);
  const axis = buildDailyChartAxis(amounts);
  const peakIndex = findPeakDayIndex(amounts);
  const peakAmountLabel =
    peakIndex >= 0 ? formatAmount(amounts[peakIndex], currency) : null;

  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Typography component="h2" sx={titleSx}>
        {title}
      </Typography>
      <Box
        aria-label={formatDailyTrendAriaLabel(
          title,
          peakAmountLabel
            ? { amount: peakAmountLabel, day: peakIndex + 1 }
            : null,
        )}
        role="img"
        sx={chartSx}
      >
        <Box aria-hidden sx={axisLabelsSx}>
          {axis.ticks.map((tick) => (
            <Typography
              key={tick}
              sx={{ ...axisLabelSx, bottom: `${(tick / axis.max) * 100}%` }}
            >
              {formatCompactAxisAmount(tick)}
            </Typography>
          ))}
        </Box>
        <Box aria-hidden sx={plotSx}>
          {axis.ticks.map((tick) => (
            <Box
              key={tick}
              sx={{ ...gridLineSx, bottom: `${(tick / axis.max) * 100}%` }}
            />
          ))}
          <Box sx={barsSx}>
            {amounts.map((amount, index) => {
              const isFuture = index >= elapsedDayCount;
              const isPeak = index === peakIndex;
              const height =
                isFuture || axis.max <= 0 ? 0 : (amount / axis.max) * 100;

              return (
                <Box key={index} sx={barColumnSx}>
                  {isPeak && peakAmountLabel ? (
                    <Box
                      component="span"
                      data-testid="statistics-daily-peak"
                      sx={{
                        ...peakBubbleSx,
                        bottom: `calc(${height}% + 6px)`,
                        transform: `translateX(${getPeakBubbleShift(index, amounts.length)})`,
                      }}
                    >
                      {peakAmountLabel}
                    </Box>
                  ) : null}
                  <Box
                    data-day={index + 1}
                    sx={{
                      ...barSx,
                      backgroundColor: isFuture
                        ? futureBarColor
                        : isPeak
                          ? peakBarColor
                          : barColor,
                      height: isFuture ? futureBarHeight : `${height}%`,
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
      <Box aria-hidden sx={dayLabelsSx}>
        {amounts.map((_, index) => {
          const day = index + 1;

          return (
            <Box key={day} sx={dayLabelSx}>
              {labeledDays.has(day) || day === amounts.length ? `${day}日` : ""}
            </Box>
          );
        })}
      </Box>
    </SectionCard>
  );
}

/** 月初 / 月末的金额气泡往内侧偏，避免超出卡片。 */
function getPeakBubbleShift(index: number, dayCount: number) {
  if (index < 3) return "-15%";
  if (index >= dayCount - 3) return "-85%";

  return "-50%";
}

const axisWidth = 36;
const barColor =
  "color-mix(in srgb, var(--user-theme-action-text) 42%, var(--user-theme-card-bg))";
const peakBarColor = "var(--user-theme-action-text)";
const futureBarColor =
  "color-mix(in srgb, var(--user-theme-bottom-nav-inactive) 30%, var(--user-theme-card-bg))";
const futureBarHeight = 10;

const titleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 17,
  fontWeight: 900,
};

const chartSx = {
  display: "flex",
  height: 168,
  mt: 4,
};

const axisLabelsSx = {
  flexShrink: 0,
  position: "relative",
  width: axisWidth,
};

const axisLabelSx = {
  color: "var(--user-theme-secondary-text)",
  fontSize: 11,
  lineHeight: 1,
  position: "absolute",
  right: 6,
  transform: "translateY(50%)",
};

const plotSx = {
  borderLeft: "1px solid var(--user-theme-card-border)",
  flex: 1,
  minWidth: 0,
  position: "relative",
};

const gridLineSx = {
  borderTop: "1px solid var(--user-theme-card-border)",
  left: 0,
  position: "absolute",
  right: 0,
};

const barsSx = {
  alignItems: "flex-end",
  display: "flex",
  gap: "2px",
  height: "100%",
  position: "relative",
  px: 0.5,
};

const barColumnSx = {
  alignItems: "flex-end",
  display: "flex",
  flex: 1,
  height: "100%",
  justifyContent: "center",
  minWidth: 0,
  position: "relative",
};

const barSx = {
  borderRadius: `${designTokens.radius.full}px ${designTokens.radius.full}px 0 0`,
  maxWidth: 8,
  width: "100%",
};

const peakBubbleSx = {
  backgroundColor: "var(--user-theme-action-text)",
  borderRadius: `${designTokens.radius.full}px`,
  color: "var(--user-theme-card-bg)",
  fontSize: 12,
  fontWeight: 800,
  left: "50%",
  position: "absolute",
  px: 1,
  py: 0.25,
  whiteSpace: "nowrap",
  zIndex: 1,
};

const dayLabelsSx = {
  display: "flex",
  gap: "2px",
  mt: 0.75,
  pl: `${axisWidth + 5}px`,
  pr: 0.5,
};

const dayLabelSx = {
  color: "var(--user-theme-secondary-text)",
  display: "flex",
  flex: 1,
  fontSize: 11,
  justifyContent: "center",
  minWidth: 0,
  overflow: "visible",
  whiteSpace: "nowrap",
};
