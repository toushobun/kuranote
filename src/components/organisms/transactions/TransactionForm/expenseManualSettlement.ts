import {
  calculateRemainingOffsetMinorUnits,
  hasTransactionItemOffset,
} from "internal/transaction";
import type { TransactionItemSummary } from "./TransactionForm.types";

type ExpenseSettlementItem = Pick<
  TransactionItemSummary,
  | "amount"
  | "category"
  | "manuallySettled"
  | "persistedId"
  | "refundedAmount"
  | "reimbursementAmount"
  | "savedManuallySettled"
>;

/**
 * 原支出明细的「手动结清」开关：已保存、有退款 / 报销抵消，
 * 且还没抵完（或已手动结清，需要能取消）时显示。
 */
export function canManuallySettleExpenseItem(item: ExpenseSettlementItem) {
  if (item.category?.type !== "expense" || !item.persistedId) return false;
  const refundedAmount = item.refundedAmount ?? "0";
  const reimbursementAmount = item.reimbursementAmount ?? "0";
  if (!hasTransactionItemOffset(refundedAmount, reimbursementAmount)) {
    return false;
  }
  if (item.savedManuallySettled === true) return true;
  const remaining = calculateRemainingOffsetMinorUnits(
    item.amount,
    refundedAmount,
    reimbursementAmount,
  );
  return remaining !== null && remaining > BigInt(0);
}

/** 只在开关与已保存状态不同时提交，未改动的明细不写入结清标记。 */
export function getExpenseManualSettlementSubmitValue(
  item: ExpenseSettlementItem,
): "" | "true" | "false" {
  if (!canManuallySettleExpenseItem(item)) return "";
  const current = item.manuallySettled === true;
  return current === (item.savedManuallySettled === true)
    ? ""
    : (String(current) as "true" | "false");
}
