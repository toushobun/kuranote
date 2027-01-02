import {
  formatRefundMinorUnits,
  toRefundMinorUnits,
  toSignedBusinessNetMinorUnits,
} from "internal/transaction";
import type { TransactionItemSummary } from "./TransactionForm/TransactionForm.types";
import type { TransactionRefundCandidate } from "types/transactions";
import { formatTransactionMonthDay } from "utils/transactions";

type LinkedIncomeDisplayItem = Pick<
  TransactionItemSummary,
  "amount" | "businessNetAmount" | "businessStatus" | "linkRateLoading"
> & {
  refundCandidate?: { id: string } | null;
  reimbursementCandidate?: { id: string } | null;
};

/** 小票与合计共用：原支出只能抵到零，剩余金额属于本次退款 / 报销收入。 */
export function getLinkedIncomeDisplayAmounts(item: LinkedIncomeDisplayItem) {
  const kind =
    item.refundCandidate || item.businessStatus?.incomeLinkRole === "refund"
      ? ("refund" as const)
      : item.reimbursementCandidate ||
          item.businessStatus?.incomeLinkRole === "reimbursement"
        ? ("reimbursement" as const)
        : null;
  if (!kind) return { kind: null, offsetAmount: 0, surplusAmount: 0 };
  if (item.linkRateLoading) {
    return { kind, offsetAmount: 0, surplusAmount: 0 };
  }

  const amountUnits = toRefundMinorUnits(item.amount);
  const businessUnits = toSignedBusinessNetMinorUnits(
    item.businessNetAmount ?? item.businessStatus?.surplusAmount ?? "0",
  );
  if (amountUnits === null || businessUnits === null) {
    return { kind: null, offsetAmount: 0, surplusAmount: 0 };
  }

  const surplusUnits =
    businessUnits > BigInt(0)
      ? businessUnits < amountUnits
        ? businessUnits
        : amountUnits
      : BigInt(0);
  return {
    kind,
    offsetAmount: Number(formatRefundMinorUnits(amountUnits - surplusUnits)),
    surplusAmount: Number(formatRefundMinorUnits(surplusUnits)),
  };
}

/** 退款 / 报销明细对应的原支出：「分类 · 商家 月/日」，一张小票有多条时据此区分（#1591）。 */
export function formatLinkTargetSummary(
  target: Pick<
    TransactionRefundCandidate,
    "categoryName" | "merchantName" | "transactionAt"
  >,
) {
  const hasDate = !Number.isNaN(Date.parse(target.transactionAt));
  const merchantAndDate = [
    target.merchantName?.trim(),
    hasDate ? formatTransactionMonthDay(target.transactionAt) : "",
  ]
    .filter(Boolean)
    .join(" ");
  return [target.categoryName, merchantAndDate].filter(Boolean).join(" · ");
}
