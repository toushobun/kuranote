import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import { sumAmountTexts } from "../TransactionForm/TransactionForm.utils";
import type { TransactionItemSummary } from "../TransactionForm/TransactionForm.types";

/** 合计调整用的两种系统明细：改大记「税费」（#1414），改小记「优惠抵扣」（#835）。 */
export type ReceiptAdjustmentKey = "consumption_tax" | "discount";

export type ReceiptTotalStep =
  | { kind: "add"; systemKey: ReceiptAdjustmentKey; amount: string }
  | { kind: "update"; itemId: number; amount: string }
  | { kind: "remove"; itemId: number };

export type ReceiptTotalChange =
  | { kind: "apply"; steps: ReceiptTotalStep[] }
  | { kind: "tooSmall"; minimum: number };

type ReceiptTotalItem = Pick<TransactionItemSummary, "amount" | "id"> & {
  category?: Pick<NonNullable<TransactionItemSummary["category"]>, "systemKey">;
};

function findAdjustmentItem(
  items: readonly ReceiptTotalItem[],
  systemKey: ReceiptAdjustmentKey,
) {
  return items.find((item) => item.category?.systemKey === systemKey);
}

/** 把某种系统明细改成指定金额：0 = 去掉，没有就新增，金额没变不动。 */
function planAdjustmentItem(
  item: ReceiptTotalItem | undefined,
  systemKey: ReceiptAdjustmentKey,
  amount: number,
  decimals: number,
): ReceiptTotalStep[] {
  if (amount === 0) return item ? [{ kind: "remove", itemId: item.id }] : [];
  const text = amount.toFixed(decimals);
  if (!item) return [{ kind: "add", systemKey, amount: text }];
  return Number(item.amount) === amount
    ? []
    : [{ kind: "update", itemId: item.id, amount: text }];
}

/**
 * 合计改成小票实付金额：其他明细不动，比其他明细合计多出的记在「税费」明细上，
 * 少的部分记在「优惠抵扣」明细上（正数）。账本没有「优惠抵扣」分类时不能改小。
 */
export function planReceiptTotalChange(
  items: readonly ReceiptTotalItem[],
  total: string,
  currency: string,
  { discountAvailable }: { discountAvailable: boolean },
): ReceiptTotalChange {
  const taxItem = findAdjustmentItem(items, "consumption_tax");
  const discountItem = findAdjustmentItem(items, "discount");
  const base = sumAmountTexts(
    items
      .filter((item) => item !== taxItem && item !== discountItem)
      .map((item) => item.amount),
  );
  const decimals = getAmountDecimalPlaces(currency);
  const difference = Number((Number(total) - base).toFixed(decimals));
  if (difference < 0 && !discountAvailable) {
    return { kind: "tooSmall", minimum: base };
  }
  return {
    kind: "apply",
    steps: [
      ...planAdjustmentItem(
        taxItem,
        "consumption_tax",
        Math.max(difference, 0),
        decimals,
      ),
      ...planAdjustmentItem(
        discountItem,
        "discount",
        Math.max(-difference, 0),
        decimals,
      ),
    ],
  };
}
