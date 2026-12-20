import Chip, { type ChipProps } from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { importJobPageMessages as m } from "config/dataImportExportMessages";
import type { ImportJobSummary } from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import {
  formatImportJobTime,
  getImportJobDisplayStatus,
  getImportJobProcessedCount,
  isImportJobActive,
  type ImportJobDisplayStatus,
} from "utils/importJobDisplay";

export const importJobStatusChipColors: Record<
  ImportJobDisplayStatus,
  ChipProps["color"]
> = {
  completed: "success",
  failed: "error",
  partial: "warning",
  preparing: "primary",
  running: "primary",
  stopped: "default",
  undone: "default",
};

/** 已停止、已撤回用描边样式，与有结果的状态区分。 */
export function importJobStatusChipVariant(status: ImportJobDisplayStatus) {
  return status === "stopped" || status === "undone" ? "outlined" : "filled";
}

/** 进度页顶部：文件、来源与开始时间、进度条、成功失败笔数与照片张数（#1242）。 */
export function ImportJobProgressCard({ job }: { job: ImportJobSummary }) {
  const status = getImportJobDisplayStatus(job);
  const processed = getImportJobProcessedCount(job);
  const active = isImportJobActive(job);

  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 700 }}>
              {job.fileName}
            </Typography>
            <Typography color="textSecondary" variant="body2">
              {m.startedAt(
                m.sourceLabels[job.source],
                formatImportJobTime(job.createdAt),
              )}
            </Typography>
          </Stack>
          <Chip
            color={importJobStatusChipColors[status]}
            label={m.statusLabels[status]}
            size="small"
            variant={importJobStatusChipVariant(status)}
          />
        </Stack>
        <ImportJobProgressBar
          color={status === "completed" ? "success" : "primary"}
          height={8}
          job={job}
        />
        <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}>
          <Typography variant="body2">
            {m.progress(processed, job.totalCount)}
          </Typography>
          <Typography sx={{ color: "success.main" }} variant="body2">
            {m.successCount(job.successCount)}
          </Typography>
          {job.failureCount > 0 ? (
            <Typography sx={{ color: "error.main" }} variant="body2">
              {m.failureCount(job.failureCount)}
            </Typography>
          ) : null}
        </Stack>
        {active && job.photoTotal > 0 ? (
          <Typography color="textSecondary" variant="body2">
            {m.photoProgress(job.photoDoneCount, job.photoTotal)}
          </Typography>
        ) : null}
      </Stack>
    </SectionCard>
  );
}

/** 已处理笔数的进度条；入口页「正在后台导入」卡片也用它（#1242）。 */
export function ImportJobProgressBar({
  color = "primary",
  height,
  job,
}: {
  color?: "primary" | "success";
  height: number;
  job: Pick<ImportJobSummary, "failureCount" | "successCount" | "totalCount">;
}) {
  const processed = getImportJobProcessedCount(job);
  return (
    <LinearProgress
      aria-label={m.progress(processed, job.totalCount)}
      color={color}
      sx={{
        borderRadius: `${designTokens.radius.full}px`,
        height,
        "& .MuiLinearProgress-bar": {
          borderRadius: `${designTokens.radius.full}px`,
        },
      }}
      value={
        job.totalCount > 0 ? Math.round((processed / job.totalCount) * 100) : 0
      }
      variant="determinate"
    />
  );
}
