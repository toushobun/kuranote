import { useActionState, useCallback, useState } from "react";

import type { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import type {
  TransactionActionState,
  TransactionStateAction,
} from "types/transactions";

/**
 * 编辑记账页的保存动作：经未保存守卫提交；有退款 / 报销关联时直接同步保存，
 * 不再弹确认窗口（#1206 验收）。
 */
export function useLinkedTransactionEditAction(
  action: TransactionStateAction,
  runSaveAction: ReturnType<typeof useUnsavedChangesGuard>["runSaveAction"],
) {
  const [dismissedState, setDismissedState] =
    useState<TransactionActionState | null>(null);

  const saveAction = useCallback(
    (previousState: TransactionActionState, formData: FormData) =>
      runSaveAction(formData, (data) => action(previousState, data)),
    [action, runSaveAction],
  );
  const [state, formAction, isPending] = useActionState(saveAction, {});

  return {
    closeFailure: () => setDismissedState(state),
    formAction,
    isFailureOpen: Boolean(state !== dismissedState && state.error),
    isPending,
    state,
  };
}
