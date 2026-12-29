import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export type StatisticsMetric = {
  color?: string;
  label: string;
  value: string;
};

/** 概览卡下方用竖线隔开的几项小指标（统计概览、商家消费详情）。 */
export function StatisticsMetricRow({
  metrics,
}: {
  metrics: readonly StatisticsMetric[];
}) {
  return (
    <>
      <Divider sx={{ borderColor: dividerColor, my: 2 }} />
      <Stack
        direction="row"
        divider={
          <Divider
            flexItem
            orientation="vertical"
            sx={{ borderColor: dividerColor }}
          />
        }
      >
        {metrics.map((metric) => (
          <Stack key={metric.label} spacing={0.5} sx={metricSx}>
            <Typography sx={metricLabelSx}>{metric.label}</Typography>
            <Typography
              sx={{ ...metricValueSx, color: metric.color ?? "text.primary" }}
            >
              {metric.value}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </>
  );
}

const dividerColor = "var(--user-theme-card-border)";

const metricSx = {
  alignItems: "center",
  flex: 1,
  minWidth: 0,
  px: 0.5,
};

const metricLabelSx = {
  color: "var(--user-theme-secondary-text)",
  fontSize: 13,
  fontWeight: 700,
};

const metricValueSx = {
  fontSize: 16,
  fontWeight: 900,
  maxWidth: "100%",
  overflowWrap: "anywhere",
  textAlign: "center",
};
