"use client";

import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import {
  dataTransferBackMessages,
  importJobPageMessages as m,
} from "config/dataImportExportMessages";
import { routePaths } from "config/paths";
import { ConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";
import {
  importJobUndoWindowMinutes,
  type ImportJobView,
} from "internal/dataImport";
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
    stop,
    stopError,
    stopping,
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
        label: dataTransferBackMessages.backToHistory,
      }}
      title={job.status === "running" ? m.pageTitle : m.detailTitle}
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
        {undone ? (
          <Alert severity="info">
            <Typography sx={{ fontWeight: 700 }} variant="body2">
              {m.undoneTitle}
            </Typography>
            {m.undoneHint}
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
                    pendingLabel={m.retryPending}
                    startIcon={<ReplayRoundedIcon />}
                    variant="contained"
                  >
                    {m.retryButton(job.failureCount)}
                  </ActionButton>
                  <ActionButton
                    disabled={retrying}
                    fullWidth
                    onClick={downloadFailedRows}
                    pending={downloading}
                    pendingLabel={m.downloadFailedPending}
                    startIcon={<DownloadRoundedIcon />}
                    variant="outlined"
                  >
                    {m.downloadFailedButton}
                  </ActionButton>
                  <Typography
                    color="textSecondary"
                    sx={{ textAlign: "center" }}
                    variant="body2"
                  >
                    {m.failedRowsHint}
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
                    title: m.stoppedTitle(job.successCount, job.totalCount),
                  }
                : undefined
            }
          />
        ) : null}
        {undo.available ? (
          <Stack spacing={1}>
            {undo.error && undo.step === "closed" ? (
              <Alert severity="error">{undo.error}</Alert>
            ) : null}
            <ActionButton
              color="error"
              disabled={retrying || downloading}
              onClick={undo.open}
              pending={undo.loadingSummary}
              pendingLabel={m.undoLoading}
              sx={{ alignSelf: "center", fontWeight: 700 }}
              variant="text"
            >
              {m.undoButton}
            </ActionButton>
            <Typography
              color="textSecondary"
              sx={{ textAlign: "center" }}
              variant="body2"
            >
              {m.undoWindowHint(importJobUndoWindowMinutes)}
            </Typography>
          </Stack>
        ) : null}
      </Stack>
      <ConfirmationDialog
        confirmColor="error"
        confirmLabel={m.undoConfirmButton}
        description={undo.summary ? m.undoConfirmBody(undo.summary) : null}
        onCancel={undo.close}
        onConfirm={undo.confirm}
        open={undo.step === "first"}
        title={m.undoConfirmTitle}
      />
      <ConfirmationDialog
        confirmColor="error"
        confirmFirst
        confirmLabel={m.undoSecondButton}
        description={m.undoSecondBody(deleteCount)}
        error={undo.step === "second" ? undo.error : null}
        onCancel={undo.close}
        onConfirm={undo.confirm}
        open={undo.step === "second"}
        pending={undo.undoing}
        pendingLabel={m.undoPending}
        title={m.undoSecondTitle}
      />
    </SettingsPageLayout>
  );
}
