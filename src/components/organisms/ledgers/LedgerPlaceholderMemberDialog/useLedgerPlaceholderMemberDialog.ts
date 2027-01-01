"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";

import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import type { OperationFeedbackState } from "molecules/ui/OperationFeedbackDialogs";
import { useActionConfirmDialog } from "molecules/ui/useActionConfirmDialog/useActionConfirmDialog";
import type {
  LedgerPlaceholderMemberActionOperation,
  LedgerPlaceholderMemberActionState,
  LedgerPlaceholderMemberActions,
  LedgerPlaceholderMemberStateAction,
  LedgerPlaceholderMemberSummary,
} from "types/ledgers";

const initialState: LedgerPlaceholderMemberActionState = {};

// 非管理者没有写 Action，hook 仍需无条件调用 useActionState。
const readOnlyAction: LedgerPlaceholderMemberStateAction = async (state) =>
  state;

const successTitles: Record<LedgerPlaceholderMemberActionOperation, string> =
  translatedMessages({
    delete: "placeholderMember.deletedTitle",
    rename: "placeholderMember.renamedTitle",
  });

/**
 * 待邀请成员弹框的状态：改名、删除两个 Server Action 的结果转换为一次性反馈，
 * 删除成功后关闭弹框；删除前二次确认，确认后在确认弹窗内等待结果，失败也显示在确认弹窗内。
 */
export function useLedgerPlaceholderMemberDialog({
  actions,
  ledgerId,
  onClose,
}: {
  actions: LedgerPlaceholderMemberActions | null;
  ledgerId: string;
  onClose: () => void;
}) {
  const [renameState, renameAction, renaming] = useActionState(
    actions?.rename ?? readOnlyAction,
    initialState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    actions?.delete ?? readOnlyAction,
    initialState,
  );
  const [feedback, setFeedback] = useState<OperationFeedbackState | null>(null);
  const [, startTransition] = useTransition();
  const handledKeysRef = useRef(new Set<string>());
  const onCloseRef = useRef(onClose);
  const [deleteTarget, setDeleteTarget] =
    useState<LedgerPlaceholderMemberSummary | null>(null);
  const deleteConfirmation = useActionConfirmDialog({
    pending: deleting,
    state: deleteState,
    submit: () => {
      if (!deleteTarget) return;
      const formData = new FormData();
      formData.set("ledgerId", ledgerId);
      formData.set("placeholderId", deleteTarget.id);
      startTransition(() => deleteAction(formData));
    },
  });

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    for (const state of [renameState, deleteState]) {
      const operation = state.operation;
      if (!operation) continue;

      if (state.error && state.errorKey) {
        // 删除失败显示在确认弹窗内。
        if (operation === "delete") continue;
        if (handledKeysRef.current.has(state.errorKey)) continue;
        handledKeysRef.current.add(state.errorKey);
        setFeedback({
          kind: "failure",
          message: state.error,
          title: translate("placeholderMember.renameFailureTitle"),
        });
      } else if (state.successKey) {
        if (handledKeysRef.current.has(state.successKey)) continue;
        handledKeysRef.current.add(state.successKey);
        setFeedback({ kind: "success", title: successTitles[operation] });
        if (operation !== "rename") onCloseRef.current();
      }
    }
  }, [deleteState, renameState]);

  function requestDelete(placeholder: LedgerPlaceholderMemberSummary) {
    setDeleteTarget(placeholder);
    deleteConfirmation.show();
  }

  return {
    closeFeedback: () => setFeedback(null),
    deleteConfirmDialogProps: {
      ...deleteConfirmation.dialogProps,
      confirmLabel: translate("placeholderMember.deleteConfirmLabel"),
      description: translate("placeholderMember.deleteConfirmDescription", {
        name: deleteTarget?.displayName ?? "",
      }),
      title: translate("placeholderMember.deleteConfirmTitle"),
    },
    deleting,
    feedback,
    renameAction,
    renaming,
    requestDelete,
  };
}
