"use client";

import { useState } from "react";

import { actionPendingMessages } from "config/actionPendingMessages";
import { ledgerSetupAbandonMessages as messages } from "config/ledgerSetupMessages";
import { ledgerSetupWriteErrorMessages } from "internal/ledger";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type { LedgerSetupAbandonAction } from "types/ledgers";

export function useAbandonLedgerSetup({
  action,
  ledgerId,
  ledgerName,
  onSuccess,
}: {
  action: LedgerSetupAbandonAction;
  ledgerId: string;
  ledgerName: string;
  onSuccess: () => void;
}) {
  const confirm = useConfirmDialog();
  // 放弃处理中通知外层锁定向导的其他操作。
  const [pending, setPending] = useState(false);
  async function abandon() {
    // 确认弹窗内等待放弃结果，失败留在弹窗显示。
    const abandoned = await confirm({
      title: messages.title(ledgerName),
      description: messages.description,
      confirmLabel: messages.abandon,
      cancelLabel: messages.cancel,
      confirmColor: "error",
      pendingLabel: actionPendingMessages.abandon,
      tone: "delete",
      action: async () => {
        setPending(true);
        try {
          const result = await action({ ledgerId });
          return result.error ?? null;
        } catch {
          return ledgerSetupWriteErrorMessages.abandonFailed;
        } finally {
          setPending(false);
        }
      },
    });
    if (abandoned) onSuccess();
  }
  return { abandon, pending };
}
