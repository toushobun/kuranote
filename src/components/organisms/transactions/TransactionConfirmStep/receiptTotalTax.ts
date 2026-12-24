import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import { sumAmountTexts } from "../TransactionForm/TransactionForm.utils";
import type { TransactionItemSummary } from "../TransactionForm/TransactionForm.types";

export type ReceiptTotalChange =
  | { kind: "add"; amount: string }
  | { kind: "update"; itemId: number; amount: string }
  | { kind: "remove"; itemId: number }
  | { kind: "unchanged" }
  | { kind: "tooSmall"; minimum: number };

type ReceiptTotalItem = Pick<TransactionItemSummary, "amount" | "id"> & {
  category?: Pick<NonNullable<TransactionItemSummary["category"]>, "systemKey">;
};

export function isConsumptionTaxItem(item: ReceiptTotalItem) {
  return item.category?.systemKey === "consumption_tax";
}

/**
 * 合计改成小票实付金额（#1414）：其他明细不动，差额记在第一条「税费」明细上。
 * 差额为 0 时去掉税费明细；比其他明细合计还小时不改。
 */
export function planReceiptTotalChange(
  items: readonly ReceiptTotalItem[],
  total: string,
  currency: string,
): ReceiptTotalChange {
  const taxItem = items.find(isConsumptionTaxItem);
  const minimum = sumAmountTexts(
    items.filter((item) => item !== taxItem).map((item) => item.amount),
  );
  const decimals = getAmountDecimalPlaces(currency);
  const tax = Number((Number(total) - minimum).toFixed(decimals));
  if (tax < 0) return { kind: "tooSmall", minimum };
  if (tax === 0) {
    return taxItem
      ? { kind: "remove", itemId: taxItem.id }
      : { kind: "unchanged" };
  }
  const amount = tax.toFixed(decimals);
  if (!taxItem) return { kind: "add", amount };
  return Number(taxItem.amount) === tax
    ? { kind: "unchanged" }
    : { kind: "update", itemId: taxItem.id, amount };
}
