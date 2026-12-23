"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ConfirmationDialog,
  DeleteConfirmationDialog,
  type ConfirmationDialogProps,
  usePreloadDeleteIllustration,
} from "molecules/ui/OperationFeedbackDialogs";

export type ConfirmDialogOptions = Pick<
  ConfirmationDialogProps,
  | "cancelLabel"
  | "confirmColor"
  | "confirmLabel"
  | "description"
  | "pendingLabel"
  | "title"
> & {
  /**
   * 点确认后在弹窗内执行的异步处理：处理中弹窗不关闭，
   * 返回错误文案时留在弹窗显示，返回空值才关闭并以 true 结束确认。
   */
  action?: () => Promise<string | null | undefined>;
  tone?: "default" | "delete";
};

type ConfirmDialog = (options: ConfirmDialogOptions) => Promise<boolean>;

const missingProvider: ConfirmDialog = () =>
  Promise.reject(
    new Error("useConfirmDialog must be used inside ConfirmDialogProvider"),
  );

const ConfirmDialogContext = createContext<ConfirmDialog>(missingProvider);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmDialogOptions | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolveRef = useRef<((result: boolean) => void) | null>(null);
  const pendingRef = useRef(false);
  // 全站共用的确认弹窗随 AppShell 常驻，进 App 后就把删除插画准备好。
  usePreloadDeleteIllustration();

  const confirm = useCallback((nextOptions: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      resolveRef.current?.(false);
      resolveRef.current = resolve;
      setError(null);
      setOptions(nextOptions);
    });
  }, []);

  const closeDialog = useCallback((result: boolean) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setOptions(null);
    setError(null);
    resolve?.(result);
  }, []);

  async function runConfirm(action: ConfirmDialogOptions["action"]) {
    if (!action) {
      closeDialog(true);
      return;
    }
    // 状态更新前的连点也只执行一次。
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const failure = await action();
      if (failure) setError(failure);
      else closeDialog(true);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  let dialog: ReactNode = null;

  if (options) {
    const { action, tone = "default", ...dialogProps } = options;
    const Dialog =
      tone === "delete" ? DeleteConfirmationDialog : ConfirmationDialog;

    dialog = (
      <Dialog
        {...dialogProps}
        error={error}
        onCancel={() => {
          if (!pendingRef.current) closeDialog(false);
        }}
        onConfirm={() => void runConfirm(action)}
        open
        pending={pending}
      />
    );
  }

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      {dialog}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog() {
  return useContext(ConfirmDialogContext);
}
