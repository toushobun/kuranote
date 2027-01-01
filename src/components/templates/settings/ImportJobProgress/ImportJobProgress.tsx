"use client";

import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import {
  importJobUndoWindowMinutes,
  type ImportJobUndoSummary,
  type ImportJobView,
} from "internal/dataImport";
import { TwoStepConfirmationDialog } from "molecules/ui/TwoStepConfirmationDialog/TwoStepConfirmationDialog";
import { DataImportExecutionStatus } from "organisms/settings/DataImportExecutionStatus/DataImportExecutionStatus";
import { ImportJobProgressCard } from "organisms/settings/ImportJobProgressCard/ImportJobProgressCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LoadImportJobAction,
  LoadImportJobFailedRowsAction,
  LoadImportJobUndoSummaryAction,
  RetryImportJobAction,
  StopImportJobAction,
  UndoImportJobAction,
} from "types/dataImport";
import {
  getImportJobUndoDeadline,
  toImportExecutionResult,
} from "utils/importJobDisplay";

import { useImportJobProgress } from "./useImportJobProgress";
import { useImportJobUndo } from "./useImportJobUndo";

export type ImportJobProgressTemplateProps = {
  initialJob: ImportJobView;
  ledgerId: string;
  loadFailedRowsAction: LoadImportJobFailedRowsAction;
  loadJobAction: LoadImportJobAction;
  loadUndoSummaryAction: LoadImportJobUndoSummaryAction;
  retryJobAction: RetryImportJobAction;
  stopJobAction: StopImportJobAction;
  undoJobAction: UndoImportJobAction;
};

function undoConfirmDescription({
  editedCount,
  linkedCount,
  photoCount,
  recordCount,
}: ImportJobUndoSummary) {
  return translate("dataImportExport.importJobPage.undoConfirmBody", {
    editedCount: String(editedCount),
    editedCountPresent: String(editedCount > 0),
    linkedCount: String(linkedCount),
    linkedCountPresent: String(linkedCount > 0),
    photoCount: String(photoCount),
    photoCountPresent: String(photoCount > 0),
    recordCount: String(recordCount),
  });
}

/** 后台导入（#1242）的进度页：导入中可以离开或停止，结束后显示导入结果。 */
export function ImportJobProgressTemplate(
  props: ImportJobProgressTemplateProps,
) {
  const {
    downloadFailedRows,
    downloading,
    job,
    reload,
    resultError,
    retry,
    retrying,
    stopConfirmation,
  } = useImportJobProgress(props);
  const undo = useImportJobUndo({
    deadline: getImportJobUndoDeadline(job),
    jobId: job.id,
    loadUndoSummaryAction: props.loadUndoSummaryAction,
    onUndone: reload,
    undoJobAction: props.undoJobAction,
  });
  const finished = job.status === "completed" || job.status === "stopped";
  const undone = job.undoneAt !== null;
  const canRetry =
    job.status === "completed" && job.failureCount > 0 && !undone;
  const deleteCount =
    (undo.summary?.recordCount ?? 0) + (undo.summary?.linkedCount ?? 0);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settingsDataImportJobs,
        label: translate("dataImportExport.dataTransferBack.backToHistory"),
      }}
      title={
        job.status === "running"
          ? translate("dataImportExport.importJobPage.pageTitle")
          : translate("dataImportExport.importJobPage.detailTitle")
      }
    >
      <Stack spacing={2}>
        <ImportJobProgressCard job={job} />
        {job.status === "running" ? (
          <>
            <Alert severity="info">
              {translate("dataImportExport.importJobPage.leaveHint")}
            </Alert>
            <ActionButton
              color="error"
              fullWidth
              onClick={stopConfirmation.open}
              variant="outlined"
            >
              {translate("dataImportExport.importJobPage.stopButton")}
            </ActionButton>
          </>
        ) : null}
        {job.status === "stopped" && job.executing ? (
          <Alert severity="info">
            {translate("dataImportExport.importJobPage.stopSettlingHint")}
          </Alert>
        ) : null}
        {undone ? (
          <Alert severity="info">
            <Typography sx={{ fontWeight: 700 }} variant="body2">
              {translate("dataImportExport.importJobPage.undoneTitle")}
            </Typography>
            {translate("dataImportExport.importJobPage.undoneHint")}
          </Alert>
        ) : null}
        {finished && !undone ? (
          <DataImportExecutionStatus
            actions={
              canRetry ? (
                <Stack spacing={1}>
                  {resultError ? (
                    <Alert severity="error">{resultError}</Alert>
                  ) : null}
                  <ActionButton
                    disabled={downloading}
                    fullWidth
                    onClick={retry}
                    pending={retrying}
                    pendingLabel={translate(
                      "dataImportExport.importJobPage.retryPending",
                    )}
                    startIcon={<ReplayRoundedIcon />}
                    variant="contained"
                  >
                    {translate("dataImportExport.importJobPage.retryButton", {
                      count: String(job.failureCount),
                    })}
                  </ActionButton>
                  <ActionButton
                    disabled={retrying}
                    fullWidth
                    onClick={downloadFailedRows}
                    pending={downloading}
                    pendingLabel={translate(
                      "dataImportExport.importJobPage.downloadFailedPending",
                    )}
                    startIcon={<DownloadRoundedIcon />}
                    variant="outlined"
                  >
                    {translate(
                      "dataImportExport.importJobPage.downloadFailedButton",
                    )}
                  </ActionButton>
                  <Typography
                    color="textSecondary"
                    sx={{ textAlign: "center" }}
                    variant="body2"
                  >
                    {translate("dataImportExport.importJobPage.failedRowsHint")}
                  </Typography>
                </Stack>
              ) : null
            }
            result={toImportExecutionResult(job)}
            splitFailuresByRetry
            summary={
              job.status === "stopped"
                ? {
                    severity: "info",
                    title: translate(
                      "dataImportExport.importJobPage.stoppedTitle",
                      {
                        success: String(job.successCount),
                        total: String(job.totalCount),
                      },
                    ),
                  }
                : undefined
            }
          />
        ) : null}
        {undo.available ? (
          <Stack spacing={1}>
            {undo.summaryError ? (
              <Alert severity="error">{undo.summaryError}</Alert>
            ) : null}
            <ActionButton
              color="error"
              disabled={retrying || downloading}
              onClick={undo.open}
              pending={undo.loadingSummary}
              pendingLabel={translate(
                "dataImportExport.importJobPage.undoLoading",
              )}
              sx={{ alignSelf: "center", fontWeight: 700 }}
              variant="text"
            >
              {translate("dataImportExport.importJobPage.undoButton")}
            </ActionButton>
            <Typography
              color="textSecondary"
              sx={{ textAlign: "center" }}
              variant="body2"
            >
              {translate("dataImportExport.importJobPage.undoWindowHint", {
                minutes: String(importJobUndoWindowMinutes),
              })}
            </Typography>
          </Stack>
        ) : null}
      </Stack>
      <TwoStepConfirmationDialog
        error={stopConfirmation.error}
        first={{
          confirmLabel: translate(
            "dataImportExport.importJobPage.stopConfirmButton",
          ),
          description: translate(
            "dataImportExport.importJobPage.stopConfirmBody",
          ),
          title: translate("dataImportExport.importJobPage.stopConfirmTitle"),
        }}
        onCancel={stopConfirmation.close}
        onConfirm={stopConfirmation.confirm}
        pending={stopConfirmation.pending}
        pendingLabel={translate("dataImportExport.importJobPage.stopPending")}
        second={{
          confirmLabel: translate(
            "dataImportExport.importJobPage.stopSecondButton",
          ),
          description: translate(
            "dataImportExport.importJobPage.stopSecondBody",
          ),
          title: translate("dataImportExport.importJobPage.stopSecondTitle"),
        }}
        step={stopConfirmation.step}
      />
      <TwoStepConfirmationDialog
        error={undo.confirmation.error}
        first={{
          confirmLabel: translate(
            "dataImportExport.importJobPage.undoConfirmButton",
          ),
          description: undo.summary
            ? undoConfirmDescription(undo.summary)
            : null,
          title: translate("dataImportExport.importJobPage.undoConfirmTitle"),
        }}
        onCancel={undo.confirmation.close}
        onConfirm={undo.confirmation.confirm}
        pending={undo.confirmation.pending}
        pendingLabel={translate("dataImportExport.importJobPage.undoPending")}
        second={{
          confirmLabel: translate(
            "dataImportExport.importJobPage.undoSecondButton",
          ),
          description: translate(
            "dataImportExport.importJobPage.undoSecondBody",
            { count: String(deleteCount) },
          ),
          title: translate("dataImportExport.importJobPage.undoSecondTitle"),
        }}
        step={undo.confirmation.step}
      />
    </SettingsPageLayout>
  );
}
