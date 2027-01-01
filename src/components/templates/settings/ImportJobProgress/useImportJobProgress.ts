"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { translate } from "i18n/translate";
import { importJobRunApiPath } from "config/paths";
import { importJobMessages, type ImportJobView } from "internal/dataImport";
import type {
  LoadImportJobAction,
  LoadImportJobFailedRowsAction,
  RetryImportJobAction,
  StopImportJobAction,
} from "types/dataImport";
import { useTwoStepConfirm } from "molecules/ui/TwoStepConfirmationDialog/TwoStepConfirmationDialog";
import { saveFile, xlsxMimeType } from "utils/saveFile";

/** 导入中每隔这么久刷新一次进度。 */
export const importJobPollMilliseconds = 2000;
/**
 * 导入中每隔这么久请求一次执行入口：服务端的接力中断（部署、令牌快过期等）时由打开的
 * 进度页接手。正在执行时服务端靠租约直接忽略，不会重复执行。
 */
export const importJobResumeMilliseconds = 20_000;
/** 停止后等那一批写完最多刷新这么久（租约过期前执行者异常退出时不一直刷新）。 */
export const importJobSettleMilliseconds = 2 * 60 * 1000;

/** 进度页（#1242）：导入中轮询进度、接手中断的任务，以及停止导入。 */
export function useImportJobProgress({
  initialJob,
  ledgerId,
  loadFailedRowsAction,
  loadJobAction,
  retryJobAction,
  stopJobAction,
}: {
  initialJob: ImportJobView;
  ledgerId: string;
  loadFailedRowsAction: LoadImportJobFailedRowsAction;
  loadJobAction: LoadImportJobAction;
  retryJobAction: RetryImportJobAction;
  stopJobAction: StopImportJobAction;
}) {
  const [job, setJob] = useState(initialJob);
  const [retrying, setRetrying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [resultError, setResultError] = useState<string | null>(null);
  const running = job.status === "running";
  // 停止前开始的那一批还在写：继续刷新，直到写完，成功失败笔数才对得上。
  const settling = job.status === "stopped" && job.executing;

  async function loadLatest() {
    const state = await loadJobAction(job.id).catch(() => null);
    if (state?.job) setJob(state.job);
  }
  const refresh = useEffectEvent(loadLatest);

  const resume = useEffectEvent(() => {
    void fetch(importJobRunApiPath(job.id, ledgerId), {
      method: "POST",
    }).catch(() => undefined);
  });

  useEffect(() => {
    if (!running) return;
    resume();
    const poll = window.setInterval(() => {
      void refresh();
    }, importJobPollMilliseconds);
    const resumeTimer = window.setInterval(resume, importJobResumeMilliseconds);
    // 从其他 App 切回来时立刻刷新并接手，不等下一次定时。
    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") return;
      void refresh();
      resume();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(resumeTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [running]);

  useEffect(() => {
    if (!settling) return;
    const poll = window.setInterval(() => {
      void refresh();
    }, importJobPollMilliseconds);
    const settle = window.setTimeout(
      () => window.clearInterval(poll),
      importJobSettleMilliseconds,
    );
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(settle);
    };
  }, [settling]);

  /** 「停止导入」：两次确认后停止；失败原因留在第二次确认弹窗里。 */
  const stopConfirmation = useTwoStepConfirm(async () => {
    try {
      const state = await stopJobAction(job.id);
      if (state.error) return state.error;
      await loadLatest();
      return null;
    } catch {
      return importJobMessages.stopFailed;
    }
  });

  /** 「重试失败的 N 笔」：任务回到导入中后，上面的轮询会接手执行。 */
  async function retry() {
    setRetrying(true);
    setResultError(null);
    try {
      const state = await retryJobAction(job.id);
      if (state.error) {
        setResultError(state.error);
        return;
      }
      await loadLatest();
    } catch {
      setResultError(importJobMessages.retryFailed);
    } finally {
      setRetrying(false);
    }
  }

  /** 「下载失败的行」：失败的行按导入格式写成 Excel，带失败原因。 */
  async function downloadFailedRows() {
    setDownloading(true);
    setResultError(null);
    try {
      const state = await loadFailedRowsAction(job.id);
      if (!state.rows || !state.fileName) {
        setResultError(
          state.error ??
            translate("dataImportExport.importJobPage.downloadFailed"),
        );
        return;
      }
      const { buildFailedImportRowsWorkbook } =
        await import("utils/importFailedRowsWorkbook");
      const buffer = await buildFailedImportRowsWorkbook(state.rows);
      saveFile(
        new Blob([buffer], { type: xlsxMimeType }),
        translate("dataImportExport.importJobPage.failedRowsFileName", {
          baseName: state.fileName.replace(/\.xlsx$/i, ""),
        }),
      );
    } catch {
      setResultError(
        translate("dataImportExport.importJobPage.downloadFailed"),
      );
    } finally {
      setDownloading(false);
    }
  }

  return {
    reload: loadLatest,
    downloadFailedRows,
    downloading,
    job,
    resultError,
    retry,
    retrying,
    stopConfirmation,
  };
}
