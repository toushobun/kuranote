import type { LocaleMessages } from "../../localeMessagesType";

export const transactionBusinessBadge = {
  transactionBusinessBadgeConfig: {
    pendingReimbursement: {
      description:
        "This expense is being reimbursed and still has an unsettled amount",
      label: "Awaiting reimbursement",
    },
    reimbursed: {
      description: "This expense has been settled by reimbursement income",
      label: "Reimbursed",
    },
    surplus: {
      description:
        "This refund or reimbursement exceeds the original expense; the excess counts as income",
      label: "Net gain",
    },
    refunded: {
      description: "This expense has been offset by refund income",
      label: "Refunded",
    },
    settled: {
      description:
        "This expense has been offset by refund and reimbursement income",
      label: "Settled",
    },
    refundOffset: {
      description: "The part of this expense offset by refunds",
      label: "Refund offset",
    },
    reimbursementOffset: {
      description: "The part of this expense offset by reimbursements",
      label: "Reimbursement offset",
    },
    refundIncome: {
      description: "This income is the source of a refund offset",
      label: "Refund income",
    },
    reimbursementIncome: {
      description: "This income is the source of a reimbursement offset",
      label: "Reimbursement income",
    },
  },
} as const satisfies LocaleMessages["transactionBusinessBadge"];
