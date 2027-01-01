"use client";

import Alert, { type AlertColor } from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { ReactNode } from "react";

import { translate } from "i18n/translate";
import {
  importJobAutoRetryCount,
  type ImportExecutionResult,
} from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { DataImportIssueList } from "organisms/settings/DataImportIssueList/DataImportIssueList";
import {
  groupExecutionIssues,
  type ImportRowOriginResolver,
} from "utils/groupDataImportIssues";

export function DataImportExecutionStatus({
  actions,
  result,
  rowOrigin,
  splitFailuresByRetry = false,
  summary,
}: {
  /** 结果下方的操作（后台导入的「重试失败的 N 笔」等）。 */
  actions?: ReactNode;
  result: ImportExecutionResult;
  /** 后台导入：失败分成「可以直接重试」与「需要先修改」两组。 */
  splitFailuresByRetry?: boolean;
  /** 覆盖顶部提示（例：后台导入被停止时说明导入了多少笔）。 */
  summary?: { severity: AlertColor; title: string };
  /** 随手记导入：把行号换算成原文件的表名与行号。 */
  rowOrigin?: ImportRowOriginResolver;
}) {
  const failedDetails = result.details.filter(
    (detail) => detail.status === "failed",
  );
  const failed = groupExecutionIssues(failedDetails, rowOrigin);
  const failureGroups = splitFailuresByRetry
    ? [
        {
          color: "info" as const,
          hint: translate("dataImportExport.importJobPage.retryableHint", {
            count: String(importJobAutoRetryCount),
          }),
          issues: groupExecutionIssues(
            failedDetails.filter((detail) => detail.retryable),
            rowOrigin,
          ),
          tag: translate("dataImportExport.importJobPage.retryableTag"),
        },
        {
          color: "warning" as const,
          hint: translate("dataImportExport.importJobPage.needsFixHint"),
          issues: groupExecutionIssues(
            failedDetails.filter((detail) => !detail.retryable),
            rowOrigin,
          ),
          tag: translate("dataImportExport.importJobPage.needsFixTag"),
        },
      ].filter((group) => group.issues.length > 0)
    : [];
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
      ? translate("dataImportExport.dataImportExecution.successTitle", {
          count: String(result.successCount),
        })
      : resultSeverity === "error"
        ? translate("dataImportExport.dataImportExecution.failureTitle")
        : translate("dataImportExport.dataImportExecution.partialTitle", {
            success: String(result.successCount),
            failed: String(result.failureCount),
          }));

  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Alert severity={severity}>
          <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
        </Alert>
        {splitFailuresByRetry ? (
          failureGroups.map((group, index) => (
            <Stack key={group.tag} spacing={1}>
              {index > 0 ? <Divider /> : null}
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Chip
                  color={group.color}
                  label={group.tag}
                  size="small"
                  variant="outlined"
                />
                <Typography color="textSecondary" variant="body2">
                  {group.hint}
                </Typography>
              </Stack>
              <DataImportIssueList issues={group.issues} />
            </Stack>
          ))
        ) : failed.length > 0 ? (
          <DataImportIssueList issues={failed} />
        ) : null}
        {holderMissing.length > 0 ? (
          <Stack spacing={1}>
            <Typography sx={{ color: "warning.main" }} variant="body2">
              {translate(
                "dataImportExport.dataImportExecution.holderMissingCount",
                { count: String(result.holderMissingCount) },
              )}
            </Typography>
            <DataImportIssueList issues={holderMissing} />
          </Stack>
        ) : null}
        {result.createdPlaceholderCount > 0 ? (
          <Typography variant="body2">
            {translate(
              "dataImportExport.dataImportExecution.createdPlaceholderCount",
              { count: String(result.createdPlaceholderCount) },
            )}
          </Typography>
        ) : null}
        {actions}
      </Stack>
    </SectionCard>
  );
}
