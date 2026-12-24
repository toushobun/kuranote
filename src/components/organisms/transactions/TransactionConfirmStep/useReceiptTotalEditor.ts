"use client";
import { useState } from "react";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { TransactionCategoryOption } from "types/transactions";
import { formatMoneyTextForCurrency } from "utils/transactionAmountInput";
import type { useTransactionForm } from "../TransactionForm/useTransactionForm";
import {
  formatStepCurrencyAmount,
  summarizeStepReceiptTotals,
} from "../transactionStepFlowFormat";
import { planReceiptTotalChange } from "./receiptTotalTax";

/**
 * 点合计改成小票实付金额（#1414）：差额记在「税费」明细上。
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
  const taxCategory = categoryOptions.find(
    (category) => category.systemKey === "consumption_tax",
  );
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
    const change = planReceiptTotalChange(items, total, currency);
    if (change.kind === "tooSmall") {
      setError(
        m.receiptTotalTooSmall(
          formatStepCurrencyAmount(String(change.minimum), currency),
        ),
      );
      return;
    }
    if (change.kind === "add" && taxCategory) {
      form.addItem(taxCategory.id, change.amount, null, null, null);
    } else if (change.kind === "update") {
      form.updateItem(change.itemId, { amount: change.amount });
    } else if (change.kind === "remove") {
      form.removeItem(change.itemId);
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
