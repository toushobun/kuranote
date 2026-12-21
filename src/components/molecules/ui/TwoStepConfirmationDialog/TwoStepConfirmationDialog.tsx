"use client";

import type { ButtonProps } from "@mui/material/Button";
import { type ReactNode, useState } from "react";

import { ConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";

export type TwoStepConfirmStep = "closed" | "first" | "second";

type StepContent = {
  confirmLabel: ReactNode;
  description?: ReactNode;
  title: ReactNode;
};

/**
 * 不能撤销的操作（停止导入、撤回导入等）的两次确认：第二次确认把确定按钮放在左边，
 * 防止顺手连点；确定后在第二个弹窗里等结果，失败时留在弹窗里显示原因。
 */
export function TwoStepConfirmationDialog({
  confirmColor = "error",
  error,
  first,
  onCancel,
  onConfirm,
  pending = false,
  pendingLabel,
  second,
  step,
}: {
  confirmColor?: ButtonProps["color"];
  error?: ReactNode;
  first: StepContent;
  onCancel: () => void;
  onConfirm: () => void;
  pending?: boolean;
  pendingLabel?: string;
  second: StepContent;
  step: TwoStepConfirmStep;
}) {
  return (
    <>
      <ConfirmationDialog
        confirmColor={confirmColor}
        confirmLabel={first.confirmLabel}
        description={first.description}
        onCancel={onCancel}
        onConfirm={onConfirm}
        open={step === "first"}
        title={first.title}
      />
      <ConfirmationDialog
        confirmColor={confirmColor}
        confirmFirst
        confirmLabel={second.confirmLabel}
        description={second.description}
        error={step === "second" ? error : null}
        onCancel={onCancel}
        onConfirm={onConfirm}
        open={step === "second"}
        pending={pending}
        pendingLabel={pendingLabel}
        title={second.title}
      />
    </>
  );
}

/**
 * 两次确认的步骤与执行状态。`run` 返回错误文案（成功时返回 null）；
 * 成功后关闭弹窗，失败时留在第二次确认里。
 */
export function useTwoStepConfirm(run: () => Promise<string | null>) {
  const [step, setStep] = useState<TwoStepConfirmStep>("closed");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    setStep("first");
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
    setPending(true);
    setError(null);
    try {
      const failure = await run();
      if (failure) {
        setError(failure);
        return;
      }
      setStep("closed");
    } finally {
      setPending(false);
    }
  }

  return { close, confirm, error, open, pending, step };
}
