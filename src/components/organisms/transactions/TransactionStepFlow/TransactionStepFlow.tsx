"use client";
import { useState } from "react";
import {
  TransactionOffsetEntryContext,
  TransactionOffsetEntryNotice,
} from "../TransactionOffsetEntry/TransactionOffsetEntry";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { mergeReceiptOptions } from "organisms/transactions/ReceiptCreationProvider/useReceiptCreationState";

import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import DialogContent from "@mui/material/DialogContent";
import { TransactionConfirmStep } from "../TransactionConfirmStep/TransactionConfirmStep";
import { WizardDialog } from "molecules/ui/WizardDialog/WizardDialog";
import { ReceiptMerchantDrawer } from "organisms/transactions/ReceiptMerchantDrawer/ReceiptMerchantDrawer";
import { useWizardDialogSwitchPane } from "molecules/ui/WizardDialog/wizardDialogSwitchContext";
import { EntryMethodDrawer } from "organisms/transactions/EntryMethodDrawer/EntryMethodDrawer";
import { translate } from "i18n/translate";
import type { TransactionStepFlowProps } from "./TransactionStepFlow.types";
import { useTransactionStepFlow } from "./useTransactionStepFlow";
import { EntryMethodSwitchButton } from "organisms/transactions/EntryMethodDrawer/EntryMethodSwitchButton";

/** 从商家记账：直接在小票内选择商家和填写。 */
export function TransactionStepFlow(props: TransactionStepFlowProps) {
  const active = useWizardDialogSwitchPane()?.active ?? true;
  const [initialOffsetEntry] = useState(props.offsetEntry ?? null);
  return props.open ? (
    <BackLayerScope level={active ? transactionBackLayerLevels.flow : null}>
      <TransactionOffsetEntryContext value={initialOffsetEntry}>
        <TransactionStepFlowContent
          {...props}
          offsetEntry={initialOffsetEntry}
          active={active}
        />
      </TransactionOffsetEntryContext>
    </BackLayerScope>
  ) : null;
}
function TransactionStepFlowContent(
  input: TransactionStepFlowProps & { active: boolean },
) {
  const creation = useReceiptCreation();
  const props = {
    ...input,
    merchants: mergeReceiptOptions(input.merchants, creation?.merchants),
    accounts: mergeReceiptOptions(input.accounts, creation?.accounts),
  };
  const w = useTransactionStepFlow(props);
  return (
    <BackLayerScope
      level={props.active ? transactionBackLayerLevels.receiptEditor : null}
    >
      <WizardDialog
        open={props.open}
        disableEnterTransition
        disabled={w.saving}
        onClose={() => void w.requestClose()}
        closeLabel={translate("transactionStepFlow.flow.close")}
        title={translate("transactionStepFlow.flow.title")}
        titleAction={
          <EntryMethodSwitchButton
            disabled={w.saving}
            onClick={() => w.setMethodOpen(true)}
          />
        }
      >
        <DialogContent
          sx={{ p: 2.5, display: "flex", flexDirection: "column" }}
        >
          <TransactionOffsetEntryNotice />
          <TransactionConfirmStep
            {...w.itemsOptions}
            formId={w.formId}
            form={w.form}
            photos={w.photos}
            showAutomaticNotice={w.showAutomaticNotice}
            amountItemId={w.amountItemId}
            onAmountItemChange={w.setAmountItemId}
            accountOptions={props.accounts}
            suggestions={w.suggestions}
            action={w.saveAction}
            onValidationFailed={w.onValidationFailed}
            errorMessage={w.saveState.error}
            successMessage={w.saveState.success}
            saving={w.saving}
            itemsLoading={w.itemsLoading}
            photoEntryStatus={w.photoEntryStatus}
            paymentsLoading={w.paymentsLoading}
            onMerchantClick={w.merchantPicker.openPicker}
            onAccountSelect={props.onAccountSelect}
          />
        </DialogContent>
      </WizardDialog>
      <ReceiptMerchantDrawer
        selectedMerchantId={w.form.selectedMerchantId}
        picker={{
          ...w.merchantPicker,
          open: props.active && w.merchantPicker.open,
          suspended:
            w.merchantPicker.suspended || !!props.merchantPickerSuspended,
        }}
        merchants={props.merchants}
        merchantTags={props.merchantTags}
        frequentMerchants={props.frequentMerchants}
        onAddPresets={props.onAddPresets}
      />
      <EntryMethodDrawer
        currentMethod="merchant"
        open={props.active && w.methodOpen}
        onClose={() => w.setMethodOpen(false)}
        onMethodChange={props.onMethodChange}
        onPhotoSelect={props.onPhotoSelect}
      />
      <UnsavedChangesDialog {...w.dialogProps} />
    </BackLayerScope>
  );
}
