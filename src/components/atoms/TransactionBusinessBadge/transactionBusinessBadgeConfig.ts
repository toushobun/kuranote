import type { TransactionIncomeLinkRole } from "internal/transaction";
import { translate } from "i18n/translate";

export type TransactionBusinessBadgeKind =
  | "pendingReimbursement"
  | "refunded"
  | "reimbursed"
  | "surplus"
  | "settled"
  | "refundOffset"
  | "reimbursementOffset"
  | "refundIncome"
  | "reimbursementIncome";

type TransactionBusinessBadgeConfig = {
  backgroundColor: string;
  color: string;
  description: string;
  label: string;
};

export const transactionBusinessBadgeConfig = {
  pendingReimbursement: {
    backgroundColor: "var(--user-theme-business-pending-bg)",
    color: "var(--user-theme-business-pending-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.pendingReimbursement.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.pendingReimbursement.label",
    ),
  },
  reimbursed: {
    backgroundColor: "var(--user-theme-business-completed-bg)",
    color: "var(--user-theme-business-completed-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursed.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursed.label",
    ),
  },
  surplus: {
    backgroundColor: "var(--user-theme-business-surplus-bg)",
    color: "var(--user-theme-business-surplus-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.surplus.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.surplus.label",
    ),
  },
  refunded: {
    backgroundColor: "var(--user-theme-income-bg)",
    color: "var(--user-theme-income-amount)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refunded.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refunded.label",
    ),
  },
  settled: {
    backgroundColor: "var(--user-theme-business-completed-bg)",
    color: "var(--user-theme-business-completed-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.settled.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.settled.label",
    ),
  },
  refundOffset: {
    backgroundColor: "var(--user-theme-income-bg)",
    color: "var(--user-theme-income-amount)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refundOffset.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refundOffset.label",
    ),
  },
  reimbursementOffset: {
    backgroundColor: "var(--user-theme-business-completed-bg)",
    color: "var(--user-theme-business-completed-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursementOffset.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursementOffset.label",
    ),
  },
  refundIncome: {
    backgroundColor: "var(--user-theme-income-bg)",
    color: "var(--user-theme-income-amount)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refundIncome.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.refundIncome.label",
    ),
  },
  reimbursementIncome: {
    backgroundColor: "var(--user-theme-business-completed-bg)",
    color: "var(--user-theme-business-completed-text)",
    description: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursementIncome.description",
    ),
    label: translate(
      "transactionBusinessBadge.transactionBusinessBadgeConfig.reimbursementIncome.label",
    ),
  },
} as const satisfies Record<
  TransactionBusinessBadgeKind,
  TransactionBusinessBadgeConfig
>;

export function getIncomeLinkRoleBadgeKind(
  role: TransactionIncomeLinkRole,
): "refundIncome" | "reimbursementIncome" {
  return role === "refund" ? "refundIncome" : "reimbursementIncome";
}
