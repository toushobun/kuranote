"use client";

import { useState } from "react";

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
  jobId,
  loadUndoSummaryAction,
  onUndone,
  undoJobAction,
}: {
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
