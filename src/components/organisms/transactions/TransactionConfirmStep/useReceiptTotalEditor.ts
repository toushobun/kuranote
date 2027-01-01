"use client";
import { useState } from "react";
import { translate } from "i18n/translate";
import type { TransactionCategoryOption } from "types/transactions";
import { formatMoneyTextForCurrency } from "utils/transactionAmountInput";
import type { useTransactionForm } from "../TransactionForm/useTransactionForm";
import {
  formatStepCurrencyAmount,
  summarizeStepReceiptTotals,
} from "../transactionStepFlowFormat";
import { planReceiptTotalChange } from "./receiptTotalAdjustment";

/**
 * 点合计改成小票实付金额：多出的记在「税费」明细上（#1414），少的记在「优惠抵扣」明细上（#835）。
 * 只在纯支出、没有退款 / 报销抵消的小票上可用。
 */
export function useReceiptTotalEditor({
  form,
  categoryOptions,
  readOnly,
}: {
  form: ReturnType<typeof useTransactionForm>;
  categoryOptions: readonly TransactionCategoryOption[];
  readOnly: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const currency = form.selectedAccount?.currency ?? "";
  const items = form.itemSummaries;
  const categoryBySystemKey = {
    consumption_tax: categoryOptions.find(
      (category) => category.systemKey === "consumption_tax",
    ),
    discount: categoryOptions.find(
      (category) => category.systemKey === "discount",
    ),
  };
  const taxCategory = categoryBySystemKey.consumption_tax;
  const totals = summarizeStepReceiptTotals(items);
  const editable =
    !readOnly &&
    !!taxCategory &&
    items.length > 0 &&
    totals.incomeTotal === 0 &&
    !totals.hasBusinessOffset &&
    !items.some((item) => item.linkRateLoading);

  function close() {
    setOpen(false);
    setError(undefined);
  }

  function confirm(total: string) {
    const change = planReceiptTotalChange(items, total, currency, {
      discountAvailable: !!categoryBySystemKey.discount,
    });
    if (change.kind === "tooSmall") {
      setError(
        translate("transactionStepFlow.flow.receiptTotalTooSmall", {
          minimum: formatStepCurrencyAmount(String(change.minimum), currency),
        }),
      );
      return;
    }
    for (const step of change.steps) {
      if (step.kind === "add") {
        const category = categoryBySystemKey[step.systemKey];
        if (category) form.addItem(category.id, step.amount, null, null, null);
      } else if (step.kind === "update") {
        form.updateItem(step.itemId, { amount: step.amount });
      } else {
        form.removeItem(step.itemId);
      }
    }
    close();
  }

  return {
    editable,
    open,
    error,
    value: formatMoneyTextForCurrency(String(totals.expenseTotal), currency),
    openEditor: () => setOpen(true),
    close,
    confirm,
  };
}
