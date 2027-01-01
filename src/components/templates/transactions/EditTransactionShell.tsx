"use client";

import { useActionState, useCallback, useState, type ReactNode } from "react";

import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import { EditTransactionActionButton } from "molecules/transactions/EditTransactionActionButton/EditTransactionActionButton";
import Stack from "@mui/material/Stack";

import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";

import { translate } from "i18n/translate";
import {
  transactionErrorCodes,
  transactionLinkedEditErrorTitles,
  type TransactionEditRestriction,
} from "internal/transaction";
import { TransactionEditRestrictionAlert } from "molecules/transactions/TransactionEditRestrictionAlert";
import {
  DeleteConfirmationDialog,
  FailureFeedbackDialog,
} from "molecules/ui/OperationFeedbackDialogs";
import { useActionConfirmDialog } from "molecules/ui/useActionConfirmDialog/useActionConfirmDialog";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { EditTransactionDirtyProvider } from "organisms/transactions/EditTransactionDirtyContext/EditTransactionDirtyContext";
import type {
  TransactionActionState,
  TransactionStateAction,
} from "types/transactions";
import { transactionEditRestrictionMessages } from "utils/transactionMessages";

import { TransactionPageTopBar } from "./TransactionPageTopBar";
import { useLinkedTransactionEditAction } from "./useLinkedTransactionEditAction";

const deleteTransactionFormId = "delete-transaction-form";

type EditTransactionShellProps = {
  /** 保存编辑的 Server Action，与删除经同一个未保存守卫执行。 */
  action: TransactionStateAction;
  canDelete: boolean;
  /** 编辑表单（含自己的保存按钮），删除按钮显示在它下方。 */
  children: (edit: {
    formAction: (formData: FormData) => void;
    isPending: boolean;
    saveDisabled: boolean;
    onValidationFailed: () => void;
  }) => ReactNode;
  deleteAction: TransactionStateAction;
  editRestriction: TransactionEditRestriction | null;
  hasLinkedIncomeItems: boolean;
  /** 离开确认里的「保存并退出」按这个 id 提交编辑表单。 */
  saveFormId: string;
  transactionRecordId: string;
};

/**
 * 编辑记账页（普通记录的小票、转账）的外框（#962）：顶栏、限制提示、删除、
 * 未保存离开确认与保存 / 删除失败提示。
 * 只有表单经 useEditTransactionDirty 报告交易字段变化时才算未保存，
 * 商家搜索等抽屉里的输入不算。
 */
export function EditTransactionShell({
  action,
  canDelete,
  children,
  deleteAction,
  editRestriction,
  hasLinkedIncomeItems,
  saveFormId,
  transactionRecordId,
}: EditTransactionShellProps) {
  const readOnly = editRestriction !== null;
  const [dirtySources, setDirtySources] = useState({
    form: false,
    photos: false,
  });
  const setHasUnsavedChanges = useCallback(
    (dirty: boolean, source: "form" | "photos" = "form") =>
      setDirtySources((current) =>
        current[source] === dirty ? current : { ...current, [source]: dirty },
      ),
    [],
  );
  const hasUnsavedChanges = dirtySources.form || dirtySources.photos;
  const guard = useUnsavedChangesGuard({
    isDirty: hasUnsavedChanges && !readOnly,
    saveFormId,
  });
  const editAction = useLinkedTransactionEditAction(
    action,
    guard.runSaveAction,
  );
  const [deleteState, deleteFormAction, deleting] = useActionState(
    (state: TransactionActionState, data: FormData) =>
      guard.runAction(() => deleteAction(state, data)),
    {},
  );
  const deleteConfirmation = useActionConfirmDialog({
    pending: deleting,
    state: deleteState,
    submit: () => {
      const form = document.getElementById(deleteTransactionFormId);
      if (form instanceof HTMLFormElement) form.requestSubmit();
    },
  });

  return (
    <EditTransactionDirtyProvider onDirty={setHasUnsavedChanges}>
      <Stack spacing={0}>
        <TransactionPageTopBar
          title={
            readOnly
              ? transactionEditRestrictionMessages.pageTitle
              : translate("transactionStepFlow.flow.editTitle")
          }
        />
        {editRestriction ? (
          <Box sx={editRestrictionAlertSx}>
            <TransactionEditRestrictionAlert reason={editRestriction} />
          </Box>
        ) : null}
        {children({
          ...editAction,
          saveDisabled: deleting,
          onValidationFailed: guard.cancelSave,
        })}
        {canDelete ? (
          <EditTransactionDeleteButton
            disabled={editAction.isPending}
            onClick={deleteConfirmation.show}
            pending={deleting}
          />
        ) : null}
      </Stack>
      <form action={deleteFormAction} id={deleteTransactionFormId}>
        <input
          name="transactionRecordId"
          readOnly
          type="hidden"
          value={transactionRecordId}
        />
      </form>
      <UnsavedChangesDialog {...guard.dialogProps} />
      <DeleteConfirmationDialog
        {...deleteConfirmation.dialogProps}
        error={
          deleteConfirmation.dialogProps.error &&
          deleteState.errorCode ===
            transactionErrorCodes.linkedDeleteForbidden ? (
            <>
              <AlertTitle>
                {transactionLinkedEditErrorTitles.deleteForbidden}
              </AlertTitle>
              {deleteConfirmation.dialogProps.error}
            </>
          ) : (
            deleteConfirmation.dialogProps.error
          )
        }
        description={
          hasLinkedIncomeItems
            ? translate(
                "transactionUi.EditTransactionShell.deleteLinkedDescription",
              )
            : translate("transactionUi.EditTransactionShell.deleteDescription")
        }
        title={translate("transactionUi.EditTransactionShell.deleteTitle")}
      />
      <FailureFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={editAction.state.error}
        onClose={() => {
          editAction.closeFailure();
        }}
        open={editAction.isFailureOpen}
        title={translate("transactionUi.EditTransactionShell.saveFailed")}
      />
    </EditTransactionDirtyProvider>
  );
}

const editRestrictionAlertSx = {
  pb: 1.5,
};

/** 编辑记账页小票下方的「删除」；加载画面里也直接显示。 */
export function EditTransactionDeleteButton({
  disabled = false,
  onClick,
  pending = false,
}: {
  disabled?: boolean;
  onClick?: () => void;
  pending?: boolean;
}) {
  return (
    <EditTransactionActionButton
      color="error"
      onClick={onClick}
      disabled={disabled}
      pending={pending}
      pendingLabel={translate("actionPending.remove")}
      variant="outlined"
      sx={{ mt: 1.5 }}
    >
      {translate("transactionStepFlow.flow.delete")}
    </EditTransactionActionButton>
  );
}
