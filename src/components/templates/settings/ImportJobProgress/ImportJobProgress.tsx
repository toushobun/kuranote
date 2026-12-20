"use client";

import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import {
  dataTransferBackMessages,
  importJobPageMessages as m,
} from "config/dataImportExportMessages";
import { routePaths } from "config/paths";
import type { ImportJobView } from "internal/dataImport";
import { DataImportExecutionStatus } from "organisms/settings/DataImportExecutionStatus/DataImportExecutionStatus";
import { ImportJobProgressCard } from "organisms/settings/ImportJobProgressCard/ImportJobProgressCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LoadImportJobAction,
  StopImportJobAction,
} from "types/dataImport";
import { toImportExecutionResult } from "utils/importJobDisplay";

import { useImportJobProgress } from "./useImportJobProgress";

export type ImportJobProgressTemplateProps = {
  initialJob: ImportJobView;
  ledgerId: string;
  loadJobAction: LoadImportJobAction;
  stopJobAction: StopImportJobAction;
};

/** 后台导入（#1242）的进度页：导入中可以离开或停止，结束后显示导入结果。 */
export function ImportJobProgressTemplate(
  props: ImportJobProgressTemplateProps,
) {
  const { job, stop, stopError, stopping } = useImportJobProgress(props);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      }}
      title={m.pageTitle}
    >
      <Stack spacing={2}>
        <ImportJobProgressCard job={job} />
        {job.status === "running" ? (
          <>
            <Alert severity="info">{m.leaveHint}</Alert>
            {stopError ? <Alert severity="error">{stopError}</Alert> : null}
            <Stack spacing={1}>
              <ActionButton
                color="error"
                fullWidth
                onClick={stop}
                pending={stopping}
                pendingLabel={m.stopPending}
                variant="outlined"
              >
                {m.stopButton}
              </ActionButton>
              <Typography
                color="textSecondary"
                sx={{ textAlign: "center" }}
                variant="body2"
              >
                {m.stopHint}
              </Typography>
            </Stack>
          </>
        ) : null}
        {job.status === "completed" || job.status === "stopped" ? (
          <DataImportExecutionStatus
            result={toImportExecutionResult(job)}
            summary={
              job.status === "stopped"
                ? {
                    severity: "info",
                    title: m.stoppedTitle(job.successCount, job.totalCount),
                  }
                : undefined
            }
          />
        ) : null}
      </Stack>
    </SettingsPageLayout>
  );
}
