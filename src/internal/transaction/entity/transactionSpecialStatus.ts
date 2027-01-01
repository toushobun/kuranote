import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import { hasTransactionItemOffset } from "../util/refundAllocation";
import { translate } from "i18n/translate";

export const transactionSpecialStatuses = [
  "pendingReimbursement",
  "reimbursed",
  "reimbursementSurplus",
] as const;

export type TransactionSpecialStatus =
  (typeof transactionSpecialStatuses)[number];

export const transactionIncomeLinkRoles = ["refund", "reimbursement"] as const;

export type TransactionIncomeLinkRole =
  (typeof transactionIncomeLinkRoles)[number];

export type TransactionOffsetComposition = {
  refundAmount: string;
  reimbursementAmount: string;
};

export type TransactionBusinessStatus = {
  incomeLinkRole: TransactionIncomeLinkRole | null;
  offsetComposition: TransactionOffsetComposition;
  settlementStatus: TransactionSpecialStatus | null;
  /** 此退款 / 报销收入明细没有抵消到原支出的金额。 */
  surplusAmount?: string;
};

export const transactionWritableSpecialStatuses = [
  "pendingReimbursement",
] as const;

export type TransactionWritableSpecialStatus =
  (typeof transactionWritableSpecialStatuses)[number];

export type TransactionSpecialStatusFilterValue = TransactionSpecialStatus;

// 原始结算状态文案只描述母项所处的核销阶段。
// 核销来源相关的具体展示词属于 TransactionBusinessBadge 的展示态，
// 不与本状态共用同一份词表，避免筛选器等直接读取原始状态的场景借用来源特定文案。
export const transactionSpecialStatusLabels = {
  pendingReimbursement: translate(
    "transactionSpecialStatus.transactionSpecialStatusLabels.pendingReimbursement",
  ),
  reimbursed: translate(
    "transactionSpecialStatus.transactionSpecialStatusLabels.reimbursed",
  ),
  reimbursementSurplus: translate(
    "transactionSpecialStatus.transactionSpecialStatusLabels.reimbursementSurplus",
  ),
} as const satisfies Record<TransactionSpecialStatus, string>;

export const transactionSpecialStatusStorageValues = [
  "pending_reimbursement",
  "reimbursed",
  "reimbursement_surplus",
] as const;

export type TransactionSpecialStatusStorageValue =
  (typeof transactionSpecialStatusStorageValues)[number];

const storageValueByStatus = {
  pendingReimbursement: "pending_reimbursement",
  reimbursed: "reimbursed",
  reimbursementSurplus: "reimbursement_surplus",
} as const satisfies Record<
  TransactionSpecialStatus,
  TransactionSpecialStatusStorageValue
>;

const statusByStorageValue = Object.fromEntries(
  Object.entries(storageValueByStatus).map(([status, storageValue]) => [
    storageValue,
    status,
  ]),
) as Record<TransactionSpecialStatusStorageValue, TransactionSpecialStatus>;

export function toTransactionSpecialStatusStorageValue(
  status: TransactionSpecialStatus | null,
): TransactionSpecialStatusStorageValue | null {
  return status === null ? null : storageValueByStatus[status];
}

export function fromTransactionSpecialStatusStorageValue(
  value: TransactionSpecialStatusStorageValue,
): TransactionSpecialStatus;
export function fromTransactionSpecialStatusStorageValue(
  value: TransactionSpecialStatusStorageValue | null,
): TransactionSpecialStatus | null;
export function fromTransactionSpecialStatusStorageValue(
  value: TransactionSpecialStatusStorageValue | null,
): TransactionSpecialStatus | null {
  return value === null ? null : statusByStorageValue[value];
}

/** 只用于小票草稿预览；已保存候选必须使用数据库视图的 is_settled。 */
export function isTransactionItemSettledAfterOffsetPreview(
  remainingAmountMinorUnits: bigint,
  manuallySettled: boolean,
  totalOffsetMinorUnits: bigint,
) {
  return (
    remainingAmountMinorUnits <= BigInt(0) ||
    (manuallySettled && totalOffsetMinorUnits > BigInt(0))
  );
}

export function resolveTransactionBusinessStatus({
  currency,
  isRefundIncome = false,
  isReimbursementIncome = false,
  refundedAmount,
  reimbursementAmount,
  surplusAmount,
  specialStatus = null,
  isSettled = false,
}: {
  currency?: string;
  isRefundIncome?: boolean;
  isReimbursementIncome?: boolean;
  refundedAmount?: string;
  reimbursementAmount?: string;
  surplusAmount?: string;
  specialStatus?:
    | TransactionSpecialStatus
    | TransactionSpecialStatusStorageValue
    | null;
  /** 数据库 transaction_item_with_refund_and_manual_settlement.is_settled。 */
  isSettled?: boolean;
}): TransactionBusinessStatus | null {
  const storedSettlementStatus =
    specialStatus === "pending_reimbursement"
      ? "pendingReimbursement"
      : specialStatus === "reimbursement_surplus"
        ? "reimbursementSurplus"
        : specialStatus;
  const settlementStatus =
    isSettled &&
    hasTransactionItemOffset(
      refundedAmount ?? "0",
      reimbursementAmount ?? "0",
    ) &&
    storedSettlementStatus !== "reimbursementSurplus"
      ? "reimbursed"
      : storedSettlementStatus;
  const refundAmount = normalizePositiveAmount(refundedAmount, currency);
  const effectiveReimbursementAmount = settlementStatus
    ? normalizePositiveAmount(reimbursementAmount, currency)
    : "0";
  const incomeLinkRole = isRefundIncome
    ? "refund"
    : isReimbursementIncome
      ? "reimbursement"
      : null;

  if (
    settlementStatus === null &&
    incomeLinkRole === null &&
    normalizePositiveAmount(surplusAmount, currency) === "0" &&
    refundAmount === "0" &&
    effectiveReimbursementAmount === "0"
  ) {
    return null;
  }

  return {
    incomeLinkRole,
    offsetComposition: {
      refundAmount,
      reimbursementAmount: effectiveReimbursementAmount,
    },
    settlementStatus,
    ...(incomeLinkRole && Number(surplusAmount ?? "0") > 0
      ? { surplusAmount: normalizePositiveAmount(surplusAmount, currency) }
      : {}),
  };
}

function normalizePositiveAmount(
  amount: string | undefined,
  currency?: string,
) {
  const value = Number(amount ?? "0");
  if (!Number.isFinite(value) || value <= 0) return "0";
  return String(Number(value.toFixed(getAmountDecimalPlaces(currency))));
}
