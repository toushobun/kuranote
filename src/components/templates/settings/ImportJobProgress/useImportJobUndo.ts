"use client";

import { useEffect, useState } from "react";

import {
  importJobMessages,
  type ImportJobUndoSummary,
} from "internal/dataImport";
import type {
  LoadImportJobUndoSummaryAction,
  UndoImportJobAction,
} from "types/dataImport";

export type ImportJobUndoStep = "closed" | "first" | "second";

/**
 * 「撤回这次导入」（#1242）：先读会删除的笔数，弹两次确认（第二次按钮对调），
 * 确定后在弹窗里等删除完成；失败时留在弹窗里显示原因，可以再点一次接着删。
 */
export function useImportJobUndo({
  deadline,
  jobId,
  loadUndoSummaryAction,
  onUndone,
  undoJobAction,
}: {
  /** 还能撤回的截止时间（毫秒）；不能撤回时为 null。 */
  deadline: number | null;
  jobId: string;
  loadUndoSummaryAction: LoadImportJobUndoSummaryAction;
  onUndone: () => Promise<void>;
  undoJobAction: UndoImportJobAction;
}) {
  const [step, setStep] = useState<ImportJobUndoStep>("closed");
  const [summary, setSummary] = useState<ImportJobUndoSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const available = deadline !== null && now < deadline;

  // 到了截止时间就收起撤回入口（服务端也会拒绝）。
  useEffect(() => {
    if (deadline === null || !Number.isFinite(deadline)) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(deadline - Date.now(), 0) + 1,
    );
    return () => window.clearTimeout(timer);
  }, [deadline]);

  async function open() {
    setLoadingSummary(true);
    setError(null);
    try {
      const state = await loadUndoSummaryAction(jobId);
      if (!state.summary) {
        setError(state.error ?? importJobMessages.undoFailed);
        return;
      }
      setSummary(state.summary);
      setStep("first");
    } catch {
      setError(importJobMessages.undoFailed);
    } finally {
      setLoadingSummary(false);
    }
  }

  function close() {
    setStep("closed");
    setError(null);
  }

  async function confirm() {
    if (step === "first") {
      setStep("second");
      return;
    }
    setUndoing(true);
    setError(null);
    try {
      const state = await undoJobAction(jobId);
      if (state.error) {
        setError(state.error);
        return;
      }
      await onUndone();
      setStep("closed");
    } catch {
      setError(importJobMessages.undoFailed);
    } finally {
      setUndoing(false);
    }
  }

  return {
    available,
    close,
    confirm,
    error,
    loadingSummary,
    open,
    step,
    summary,
    undoing,
  };
}
