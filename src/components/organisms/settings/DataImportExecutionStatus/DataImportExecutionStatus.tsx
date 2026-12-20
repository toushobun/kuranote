"use client";

import Alert, { type AlertColor } from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { dataImportExecutionMessages as messages } from "config/dataImportExportMessages";
import type { ImportExecutionResult } from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { DataImportIssueList } from "organisms/settings/DataImportIssueList/DataImportIssueList";
import {
  groupExecutionIssues,
  type ImportRowOriginResolver,
} from "utils/groupDataImportIssues";

export function DataImportExecutionStatus({
  result,
  rowOrigin,
  summary,
}: {
  result: ImportExecutionResult;
  /** 覆盖顶部提示（例：后台导入被停止时说明导入了多少笔）。 */
  summary?: { severity: AlertColor; title: string };
  /** 随手记导入：把行号换算成原文件的表名与行号。 */
  rowOrigin?: ImportRowOriginResolver;
}) {
  const failed = groupExecutionIssues(
    result.details.filter((detail) => detail.status === "failed"),
    rowOrigin,
  );
  const holderMissing = groupExecutionIssues(
    result.details.filter((detail) => detail.status === "holderMissing"),
    rowOrigin,
  );
  const resultSeverity =
    result.failureCount === 0
      ? "success"
      : result.successCount === 0
        ? "error"
        : "warning";
  const severity = summary?.severity ?? resultSeverity;
  const title =
    summary?.title ??
    (resultSeverity === "success"
      ? messages.successTitle(result.successCount)
      : resultSeverity === "error"
        ? messages.failureTitle
        : messages.partialTitle(result.successCount, result.failureCount));

  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Alert severity={severity}>
          <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
        </Alert>
        {failed.length > 0 ? <DataImportIssueList issues={failed} /> : null}
        {holderMissing.length > 0 ? (
          <Stack spacing={1}>
            <Typography sx={{ color: "warning.main" }} variant="body2">
              {messages.holderMissingCount(result.holderMissingCount)}
            </Typography>
            <DataImportIssueList issues={holderMissing} />
          </Stack>
        ) : null}
        {result.createdPlaceholderCount > 0 ? (
          <Typography variant="body2">
            {messages.createdPlaceholderCount(result.createdPlaceholderCount)}
          </Typography>
        ) : null}
      </Stack>
    </SectionCard>
  );
}
