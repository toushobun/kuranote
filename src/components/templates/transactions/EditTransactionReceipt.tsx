"use client";
import { startTransition, useEffect } from "react";
import { useReceiptPhotos } from "organisms/transactions/ReceiptParts/useReceiptPhotos";
import { useEditTransactionDirty } from "organisms/transactions/EditTransactionDirtyContext/EditTransactionDirtyContext";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { mergeReceiptOptions } from "organisms/transactions/ReceiptCreationProvider/useReceiptCreationState";

import { flowMessages as m } from "config/transactionStepFlowMessages";
import type {
  FrequentMerchant,
  TransactionEditRestriction,
} from "internal/transaction";
import { ReceiptMerchantDrawer } from "organisms/transactions/ReceiptMerchantDrawer/ReceiptMerchantDrawer";
import type { FlowMerchant } from "organisms/transactions/MerchantStep/MerchantStep.types";
import { TransactionConfirmStep } from "organisms/transactions/TransactionConfirmStep/TransactionConfirmStep";
import type { TransactionFormInitialValues } from "organisms/transactions/TransactionForm/TransactionForm.types";
import type { MerchantTag } from "types/merchants";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionStateAction,
} from "types/transactions";

import { TransactionOffsetActions } from "organisms/transactions/TransactionOffsetActions/TransactionOffsetActions";
import { EditTransactionShell } from "./EditTransactionShell";
import { useEditAccountOptions } from "./useEditAccountOptions";
import { useEditTransactionReceipt } from "./useEditTransactionReceipt";

const editReceiptFormId = "edit-transaction-receipt-form";

type EditTransactionReceiptTemplateProps = {
  accountOptions: TransactionAccountOption[];
  action: TransactionStateAction;
  /** 已归档的付款账户（只读时用来显示账户名称与记录实际币种）。 */
  archivedAccountOptions?: TransactionAccountOption[];
  canDelete: boolean;
  canWriteTransactions: boolean;
  categoryOptions: TransactionCategoryOption[];
  deleteAction: TransactionStateAction;
  /** 有限制时显示只读小票（没有铅笔、×、保存）。 */
  editRestriction: TransactionEditRestriction | null;
  frequentMerchants: FrequentMerchant[];
  initialValues: TransactionFormInitialValues;
  ledgerId: string;
  merchantOptions: FlowMerchant[];
  merchantTags: MerchantTag[];
  multiAccountPaymentEnabled: boolean;
  transactionItemSpecialStatusEnabled: boolean;
  manualSettlementAction?: TransactionStateAction;
};

/** 编辑普通记录（#962）：显示预填的小票，删除按钮在保存下方。 */
export function EditTransactionReceiptTemplate(
  props: EditTransactionReceiptTemplateProps,
) {
  const transactionRecordId = props.initialValues.transactionRecordId;
  if (!transactionRecordId) {
    throw new Error("transactionRecordId is required for edit transaction.");
  }

  return (
    <BackLayerScope level={transactionBackLayerLevels.receiptEditor}>
      <EditTransactionShell
        key={transactionRecordId}
        action={props.action}
        canDelete={props.canDelete}
        deleteAction={props.deleteAction}
        editRestriction={props.editRestriction}
        hasLinkedIncomeItems={props.initialValues.items.some(
          (item) => item.businessStatus?.incomeLinkRole != null,
        )}
        initialLinkedTargets={props.initialValues.items.flatMap((item) => {
          if (!item.id || !item.businessStatus?.incomeLinkRole) return [];
          const candidate =
            item.businessStatus.incomeLinkRole === "refund"
              ? item.refundCandidate
              : item.reimbursementCandidate;
          return candidate
            ? [
                {
                  incomeItemId: item.id,
                  kind: item.businessStatus.incomeLinkRole,
                  label: candidate.categoryName,
                  currency: candidate.accountCurrency,
                  surplus: item.businessNetAmount ?? item.amount,
                  targetItemId: candidate.id,
                },
              ]
            : [];
        })}
        saveFormId={editReceiptFormId}
        transactionRecordId={transactionRecordId}
      >
        {(editAction) => (
          <EditTransactionReceipt
            {...props}
            formAction={editAction.formAction}
            saving={editAction.isPending}
            saveDisabled={editAction.saveDisabled}
            onValidationFailed={editAction.onValidationFailed}
          />
        )}
      </EditTransactionShell>
    </BackLayerScope>
  );
}

// 在外框的 EditTransactionDirtyProvider 内创建表单，修改小票时标记为未保存。
function EditTransactionReceipt({
  formAction,
  saving,
  saveDisabled,
  onValidationFailed,
  ...input
}: EditTransactionReceiptTemplateProps & {
  formAction: (formData: FormData) => void;
  saving: boolean;
  saveDisabled: boolean;
  onValidationFailed: () => void;
}) {
  const creation = useReceiptCreation();
  const props = {
    ...input,
    merchantOptions: mergeReceiptOptions(
      input.merchantOptions,
      creation?.merchants,
    ),
    accountOptions: mergeReceiptOptions(
      input.accountOptions,
      creation?.accounts,
    ),
  };
  const readOnly = props.editRestriction !== null;
  const photos = useReceiptPhotos({
    ledgerId: props.ledgerId,
    recordId: props.initialValues.transactionRecordId,
    readOnly,
  });
  const reportDirty = useEditTransactionDirty();
  useEffect(() => {
    reportDirty?.(photos.touched, "photos");
  }, [reportDirty, photos.touched]);
  async function submitWithPhotos(formData: FormData) {
    if (await photos.prepareForSave(formData)) {
      // 等待照片上传后，必须重新进入 Transition 才能让 ActionState 跟踪 pending。
      startTransition(() => formAction(formData));
    }
  }
  const accountOptions = useEditAccountOptions(
    props.accountOptions,
    props.archivedAccountOptions,
  );
  const w = useEditTransactionReceipt({
    accountOptions,
    initialValues: props.initialValues,
    itemsOptions: {
      categoryOptions: props.categoryOptions,
      multiAccountPaymentEnabled: props.multiAccountPaymentEnabled,
      transactionItemSpecialStatusEnabled:
        props.transactionItemSpecialStatusEnabled,
    },
    ledgerId: props.ledgerId,
    merchantOptions: props.merchantOptions,
    readOnly,
  });

  return (
    <>
      {/* 编辑前后都是普通记录；记录类型由服务端按净额决定。 */}
      <input
        form={editReceiptFormId}
        name="sourceType"
        readOnly
        type="hidden"
        value={props.initialValues.type}
      />
      <TransactionConfirmStep
        {...w.itemsOptions}
        form={w.form}
        formId={editReceiptFormId}
        initialValues={props.initialValues}
        amountItemId={w.amountItemId}
        onAmountItemChange={w.setAmountItemId}
        accountOptions={accountOptions}
        suggestions={w.suggestions}
        action={submitWithPhotos}
        photos={photos}
        onValidationFailed={onValidationFailed}
        saving={saving || photos.savingPhotos}
        saveDisabled={saveDisabled}
        submitLabel={m.saveEdit}
        onMerchantClick={w.merchantPicker.openPicker}
        readOnly={readOnly}
        footer={
          <TransactionOffsetActions
            initialValues={props.initialValues}
            canWriteTransactions={props.canWriteTransactions}
            canManuallySettle={
              props.canWriteTransactions &&
              props.editRestriction !== "permission"
            }
            transactionItemSpecialStatusEnabled={
              props.transactionItemSpecialStatusEnabled
            }
            manualSettlementAction={props.manualSettlementAction}
            currency={
              accountOptions.find(
                (account) =>
                  account.id === props.initialValues.payments[0]?.accountId,
              )?.currency ??
              props.archivedAccountOptions?.find(
                (account) =>
                  account.id === props.initialValues.payments[0]?.accountId,
              )?.currency
            }
          />
        }
      />
      <ReceiptMerchantDrawer
        selectedMerchantId={w.form.selectedMerchantId}
        picker={w.merchantPicker}
        merchants={props.merchantOptions}
        merchantTags={props.merchantTags}
        frequentMerchants={props.frequentMerchants}
      />
    </>
  );
}
