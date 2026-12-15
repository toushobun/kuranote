import {
  formatRefundMinorUnits,
  toRefundMinorUnits,
  toSignedBusinessNetMinorUnits,
} from "internal/transaction/util/refundAllocation";
import type { TransactionListItem } from "internal/transaction/service/read/transactionReadModels";
import type { TransactionRefundCandidate } from "internal/transaction/entity/transactionReadModels";

/** 把候选记录展开成原支出明细；服务端分页与搜索展示共用相同转换。 */
export function toTransactionLinkCandidates(
  items: TransactionListItem[],
): TransactionRefundCandidate[] {
  return items.flatMap((record) =>
    record.categoryItems.flatMap((item) => {
      if (
        item.categoryType !== "expense" ||
        !item.id ||
        item.remainingRefundableAmount === undefined
      ) {
        return [];
      }
      return [
        {
          accountCurrency: record.account_currency,
          accountId: record.account_id,
          accountName: record.account_name,
          merchantName: record.merchant_name,
          merchantId: record.merchant_id,
          merchantIconUrl: record.merchant_icon_url,
          amount: item.amount,
          categoryName: item.categoryName,
          id: item.id,
          parentCategoryName: item.parentCategoryName,
          note:
            (record.record_note === undefined
              ? record.note?.trim()
              : record.record_note?.trim()) ||
            item.note?.trim() ||
            null,
          refundedAmount: item.refundedAmount ?? "0",
          reimbursementAmount:
            item.businessStatus?.offsetComposition.reimbursementAmount ?? "0",
          remainingRefundableAmount: item.remainingRefundableAmount,
          manuallySettled: item.manuallySettled === true,
          isSettled: item.isSettled === true,
          transactionAt: record.transaction_at,
          transactionRecordId: record.id,
        },
      ];
    }),
  );
}

/** 已保存候选直接使用数据库字段；只有小票草稿调整后才由 adjustLinkCandidate 重算。 */
export function isLinkCandidateSettled(candidate: TransactionRefundCandidate) {
  if (candidate.isSettled !== undefined) return candidate.isSettled;

  const remaining = toSignedBusinessNetMinorUnits(
    candidate.remainingRefundableAmount,
  );
  const hasOffset =
    (toRefundMinorUnits(candidate.refundedAmount) ?? BigInt(0)) +
      (toRefundMinorUnits(candidate.reimbursementAmount ?? "0") ?? BigInt(0)) >
    BigInt(0);

  return (
    (remaining !== null && remaining <= BigInt(0)) ||
    (candidate.manuallySettled === true && hasOffset)
  );
}

/** 已有部分抵扣且剩余大于零的原支出，退款与报销共同按这个状态分组。 */
export function isLinkCandidatePartiallySettled(
  candidate: TransactionRefundCandidate,
) {
  const remaining = toSignedBusinessNetMinorUnits(
    candidate.remainingRefundableAmount,
  );
  const amount = toRefundMinorUnits(candidate.amount);
  return (
    !isLinkCandidateSettled(candidate) &&
    remaining !== null &&
    amount !== null &&
    remaining > BigInt(0) &&
    remaining < amount
  );
}

/** 已结清或核销结余的原支出仍可选择，金额由用户另行输入。 */
export function getLinkCandidateDefaultAmount(
  candidate: TransactionRefundCandidate,
) {
  const remaining = toSignedBusinessNetMinorUnits(
    candidate.remainingRefundableAmount,
  );
  return !isLinkCandidateSettled(candidate) &&
    remaining !== null &&
    remaining > BigInt(0)
    ? candidate.remainingRefundableAmount
    : "";
}

/** 数据库核销值加上小票中未保存的关联变更；正在编辑的明细不重复计入。 */
export function adjustLinkCandidate(
  candidate: TransactionRefundCandidate,
  draftItems: readonly {
    id?: number;
    amount: string;
    refundCandidate?: { id: string } | null;
    reimbursementCandidate?: { id: string } | null;
    manuallySettled?: boolean;
  }[],
  initialItems: readonly {
    amount: string;
    refundCandidate?: { id: string } | null;
    reimbursementCandidate?: { id: string } | null;
  }[],
  editingItemId: number | null = null,
): TransactionRefundCandidate {
  let refunded = toRefundMinorUnits(candidate.refundedAmount) ?? BigInt(0);
  let reimbursed =
    toRefundMinorUnits(candidate.reimbursementAmount ?? "0") ?? BigInt(0);
  let remaining =
    toSignedBusinessNetMinorUnits(candidate.remainingRefundableAmount) ??
    BigInt(0);
  const apply = (
    items: readonly {
      amount: string;
      refundCandidate?: { id: string } | null;
      reimbursementCandidate?: { id: string } | null;
    }[],
    sign: bigint,
  ) => {
    for (const item of items) {
      if (item.refundCandidate?.id === candidate.id) {
        const amount = toRefundMinorUnits(item.amount);
        if (amount === null) continue;
        refunded += sign * amount;
        remaining -= sign * amount;
      }
      if (item.reimbursementCandidate?.id === candidate.id) {
        const amount = toRefundMinorUnits(item.amount);
        if (amount === null) continue;
        reimbursed += sign * amount;
        remaining -= sign * amount;
      }
    }
  };

  apply(initialItems, BigInt(-1));
  apply(
    draftItems.filter((item) => item.id !== editingItemId),
    BigInt(1),
  );
  const draftManualSettlement = draftItems.find(
    (item) =>
      item.refundCandidate?.id === candidate.id ||
      item.reimbursementCandidate?.id === candidate.id,
  )?.manuallySettled;
  const manuallySettled = draftManualSettlement ?? candidate.manuallySettled;
  const hasOffset = refunded + reimbursed > BigInt(0);

  return {
    ...candidate,
    manuallySettled,
    isSettled:
      remaining <= BigInt(0) || (manuallySettled === true && hasOffset),
    refundedAmount: formatRefundMinorUnits(refunded),
    reimbursementAmount: formatRefundMinorUnits(reimbursed),
    remainingRefundableAmount: formatRefundMinorUnits(remaining),
  };
}
