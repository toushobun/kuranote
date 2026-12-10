"use client";
import { TransactionItemPickerDrawer } from "organisms/transactions/TransactionItemPickerDrawer/TransactionItemPickerDrawer";
import { useReceiptCreation } from "../ReceiptCreationProvider/ReceiptCreationProvider";
import type { TransactionReceiptProps } from "../TransactionConfirmStep/TransactionConfirmStep.types";
import { getMissingIncomeLinkKind } from "../TransactionForm/TransactionForm.utils";

/** 从商家记账的选择分类抽屉：小票内添加 / 编辑明细。 */
export function TransactionStepItemPicker(props: TransactionReceiptProps) {
  const f = props.form;
  const creation = useReceiptCreation();
  return (
    <TransactionItemPickerDrawer
      {...props}
      categoryGroups={f.categoryGroups}
      categoryParentOptions={creation?.categoryParentOptions}
      onAddCategory={creation?.addCategory}
      filteredCategoryOptions={f.allNormalCategoryOptions}
      editingItemId={f.editingItemId}
      pendingLink={
        !!f.itemSummaries.find(
          (item) =>
            item.id === f.editingItemId && getMissingIncomeLinkKind(item),
        )
      }
      open={f.isSheetOpen}
      onClose={f.closeSheet}
      pickerAmount={f.pickerAmount}
      pickerMode={f.pickerMode}
      pickerModeLocked={f.pickerModeLocked}
      pickerSessionKey={f.pickerSessionKey}
      merchantId={f.selectedMerchantId}
      merchantName={f.selectedMerchant?.name}
      multiAccount={f.isMultiAccount}
      onPickerModeChange={f.handlePickerModeChange}
      onPickerAmountChange={f.setPickerAmount}
      pickerCategoryId={f.pickerCategoryId}
      pickerErrors={f.pickerErrors}
      pickerSpecialStatus={f.pickerSpecialStatus}
      specialStatusLocked={f.pickerSpecialStatusLocked}
      pickerRefundCandidate={f.pickerRefundCandidate}
      pickerReimbursementCandidate={f.pickerReimbursementCandidate}
      resolveLinkCandidate={f.resolveLinkCandidate}
      lockedLinkAmounts={f.lockedLinkAmounts}
      linkAffectedCandidates={f.linkAffectedCandidates}
      linkAffectedReimbursementCandidates={
        f.linkAffectedReimbursementCandidates
      }
      selectedAccountCurrency={f.selectedAccount?.currency}
      pickerLinkRate={f.pickerLinkRate}
      pickerRatePending={f.pickerRatePending}
      pickerRateMissing={f.pickerRateMissing}
      pickerRateFailed={f.pickerRateFailed}
      pickerRateUnavailable={f.pickerRateUnavailable}
      onRetryLinkRate={f.retryLinkRate}
      selectedCategoryGroup={f.selectedCategoryGroup}
      specialStatusEnabled={props.transactionItemSpecialStatusEnabled}
      disabledCategoryType={f.disabledCategoryType}
      onCategoryToggle={f.handlePickerCategoryToggle}
      onGroupSelect={f.handlePickerGroupSelect}
      onPickerAdd={f.handlePickerAdd}
      onRemoveItem={f.removeItem}
      onSpecialStatusChange={f.setPickerSpecialStatus}
      onRefundItemChange={f.setPickerRefundCandidate}
      onReimbursementItemChange={f.setPickerReimbursementCandidate}
    />
  );
}
