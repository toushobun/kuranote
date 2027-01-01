"use client";
import DialogContent from "@mui/material/DialogContent";
import { useActionState, useState } from "react";

import { translate } from "i18n/translate";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useWizardDialogSwitchPane } from "molecules/ui/WizardDialog/wizardDialogSwitchContext";
import {
  useEntryReceiptGuard,
  type EntryReceiptDraft,
} from "../useEntryReceiptGuard";
import { WizardDialog } from "molecules/ui/WizardDialog/WizardDialog";
import { EditTransactionDirtyProvider } from "organisms/transactions/EditTransactionDirtyContext/EditTransactionDirtyContext";
import { EntryMethodDrawer } from "organisms/transactions/EntryMethodDrawer/EntryMethodDrawer";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { mergeReceiptOptions } from "organisms/transactions/ReceiptCreationProvider/useReceiptCreationState";
import { TransferReceipt } from "organisms/transactions/TransferReceipt/TransferReceipt";
import type { ActionState } from "types/actions";
import type {
  TransactionAccountOption,
  TransactionEntryMethod,
  TransferDraftValues,
} from "types/transactions";
import { EntryMethodSwitchButton } from "organisms/transactions/EntryMethodDrawer/EntryMethodSwitchButton";

const transferFormId = "new-transfer-transaction-form";

type TransferReceiptFlowProps = {
  draft?: EntryReceiptDraft;
  accounts: TransactionAccountOption[];
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  /** 预先带入的内容（被拒绝的保存改完重新保存，#1270）。 */
  draftValues?: TransferDraftValues;
  onClose: () => void;
  onMethodChange: (method: TransactionEntryMethod) => void;
  /** 切换方式里选了「从拍照记账」的照片（#1420）。 */
  onPhotoSelect?: (file: File) => void;
};

/**
 * 记账方式「账户周转」（#1050）：与从商家记账同一个全屏外框（✕、标题、切换方式），
 * 内容是转账小票；动过小票后关闭时要确认。
 */
export function TransferReceiptFlow(props: TransferReceiptFlowProps) {
  const active = useWizardDialogSwitchPane()?.active ?? true;
  return (
    <BackLayerScope level={active ? transactionBackLayerLevels.flow : null}>
      <TransferReceiptFlowContent {...props} active={active} />
    </BackLayerScope>
  );
}

function TransferReceiptFlowContent(
  props: TransferReceiptFlowProps & { active: boolean },
) {
  const creation = useReceiptCreation();
  const accounts = mergeReceiptOptions(props.accounts, creation?.accounts);
  const [dirty, setDirty] = useState(false);
  const { guard } = useEntryReceiptGuard(
    dirty,
    transferFormId,
    props.onClose,
    props.draft,
  );
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(
    (state, data) =>
      guard.runSaveAction(data, (values) => props.action(state, values)),
    {},
  );
  const [methodOpen, setMethodOpen] = useState(false);
  return (
    <BackLayerScope
      level={props.active ? transactionBackLayerLevels.receiptEditor : null}
    >
      <EditTransactionDirtyProvider onDirty={setDirty}>
        <WizardDialog
          open
          disableEnterTransition
          disabled={saving}
          onClose={guard.requestClose}
          closeLabel={translate("transactionStepFlow.flow.close")}
          title={translate("transactionStepFlow.flow.transferTitle")}
          titleAction={
            <EntryMethodSwitchButton
              disabled={saving}
              onClick={() => setMethodOpen(true)}
            />
          }
        >
          <DialogContent
            sx={{ p: 2.5, display: "flex", flexDirection: "column" }}
          >
            <TransferReceipt
              formId={transferFormId}
              action={saveAction}
              accountOptions={accounts}
              draftValues={props.draftValues}
              errorMessage={saveState.error}
              saving={saving}
              onValidationFailed={guard.cancelSave}
            />
          </DialogContent>
        </WizardDialog>
      </EditTransactionDirtyProvider>
      <EntryMethodDrawer
        currentMethod="transfer"
        open={props.active && methodOpen}
        onClose={() => setMethodOpen(false)}
        onMethodChange={props.onMethodChange}
        onPhotoSelect={props.onPhotoSelect}
      />
      <UnsavedChangesDialog {...guard.dialogProps} />
    </BackLayerScope>
  );
}
