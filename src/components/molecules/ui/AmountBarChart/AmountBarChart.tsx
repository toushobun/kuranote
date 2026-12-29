import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import { buildDailyChartAxis, formatCompactAxisAmount } from "utils/statistics";

export type AmountBarChartBar = {
  amount: number;
  /** 横轴下方的文字；空字符串时不显示。 */
  label: string;
  /** 点柱子时读屏读出的名字（如「8月」），只在可点时使用。 */
  name?: string;
};

type AmountBarChartProps = {
  ariaLabel: string;
  bars: readonly AmountBarChartBar[];
  /** 柱子最大宽度与柱子间距（px）。 */
  barMaxWidth: number;
  barGap: number;
  currency: string;
  /** 从这一根开始是还没到的日子，显示为浅灰占位。 */
  futureFromIndex?: number;
  height: number;
  /** 加深并标出金额的那一根；-1 时都不标。 */
  highlightIndex: number;
  /** 气泡上的测试 ID。 */
  highlightTestId?: string;
  /** 传入时柱子可点（如点月份跳到那个月的明细）。 */
  onSelectBar?: (index: number) => void;
};

/** 统计每日支出与商家每月支出共用的金额柱状图：纵轴刻度、柱子、加深的一根带金额气泡。 */
export function AmountBarChart({
  ariaLabel,
  bars,
  barGap,
  barMaxWidth,
  currency,
  futureFromIndex = bars.length,
  height,
  highlightIndex,
  highlightTestId,
  onSelectBar,
}: AmountBarChartProps) {
  const axis = buildDailyChartAxis(bars.map((bar) => bar.amount));
  const highlightAmountLabel =
    highlightIndex >= 0 && bars[highlightIndex]
      ? formatAmount(bars[highlightIndex].amount, currency)
      : null;

  return (
    <>
      <Box
        aria-label={ariaLabel}
        role={onSelectBar ? "group" : "img"}
        sx={{ display: "flex", height, mt: 4 }}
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
        <Box sx={plotSx}>
          {axis.ticks.map((tick) => (
            <Box
              aria-hidden
              key={tick}
              sx={{ ...gridLineSx, bottom: `${(tick / axis.max) * 100}%` }}
            />
          ))}
          <Box sx={{ ...barsSx, gap: `${barGap}px` }}>
            {bars.map((bar, index) => {
              const isFuture = index >= futureFromIndex;
              const isHighlighted = index === highlightIndex;
              const barHeight =
                isFuture || axis.max <= 0 ? 0 : (bar.amount / axis.max) * 100;
              const column = (
                <>
                  {isHighlighted && highlightAmountLabel ? (
                    <Box
                      aria-hidden
                      component="span"
                      data-testid={highlightTestId}
                      sx={{
                        ...bubbleSx,
                        bottom: `calc(${barHeight}% + 6px)`,
                        transform: `translateX(${getBubbleShift(index, bars.length)})`,
                      }}
                    >
                      {highlightAmountLabel}
                    </Box>
                  ) : null}
                  <Box
                    aria-hidden
                    data-bar-index={index}
                    sx={{
                      ...barSx,
                      backgroundColor: isFuture
                        ? futureBarColor
                        : isHighlighted
                          ? highlightBarColor
                          : barColor,
                      height: isFuture ? futureBarHeight : `${barHeight}%`,
                      maxWidth: barMaxWidth,
                    }}
                  />
                </>
              );

              return onSelectBar ? (
                <ButtonBase
                  aria-label={`${bar.name ?? bar.label} ${formatAmount(bar.amount, currency)}`}
                  aria-pressed={isHighlighted}
                  disableRipple
                  key={index}
                  onClick={() => onSelectBar(index)}
                  sx={barColumnSx}
                >
                  {column}
                </ButtonBase>
              ) : (
                <Box key={index} sx={barColumnSx}>
                  {column}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
      <Box
        aria-hidden
        sx={{
          ...barLabelsSx,
          gap: `${barGap}px`,
        }}
      >
        {bars.map((bar, index) => (
          <Box
            key={index}
            sx={{
              ...barLabelSx,
              ...(onSelectBar && index === highlightIndex
                ? highlightedBarLabelSx
                : null),
            }}
          >
            {bar.label}
          </Box>
        ))}
      </Box>
    </>
  );
}

/** 两端的金额气泡往内侧偏，避免超出卡片。 */
function getBubbleShift(index: number, barCount: number) {
  const edgeCount = Math.max(1, Math.round(barCount / 10));
  if (index < edgeCount) return "-15%";
  if (index >= barCount - edgeCount) return "-85%";

  return "-50%";
}

const axisWidth = 36;
const barColor =
  "color-mix(in srgb, var(--user-theme-action-text) 42%, var(--user-theme-card-bg))";
const highlightBarColor = "var(--user-theme-action-text)";
const futureBarColor =
  "color-mix(in srgb, var(--user-theme-bottom-nav-inactive) 30%, var(--user-theme-card-bg))";
const futureBarHeight = 10;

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
  WebkitTapHighlightColor: "transparent",
};

const barSx = {
  borderRadius: `${designTokens.radius.full}px ${designTokens.radius.full}px 0 0`,
  width: "100%",
};

const bubbleSx = {
  backgroundColor: highlightBarColor,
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

const barLabelsSx = {
  display: "flex",
  mt: 0.75,
  pl: `${axisWidth + 5}px`,
  pr: 0.5,
};

const barLabelSx = {
  color: "var(--user-theme-secondary-text)",
  display: "flex",
  flex: 1,
  fontSize: 11,
  justifyContent: "center",
  minWidth: 0,
  overflow: "visible",
  whiteSpace: "nowrap",
};

const highlightedBarLabelSx = {
  color: "text.primary",
  fontWeight: 900,
};
