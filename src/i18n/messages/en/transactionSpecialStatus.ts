import type { LocaleMessages } from "../../localeMessagesType";

export const transactionSpecialStatus = {
  transactionSpecialStatusLabels: {
    pendingReimbursement: "Awaiting reimbursement",
    reimbursed: "Settled",
    reimbursementSurplus: "Reimbursement surplus",
  },
} as const satisfies LocaleMessages["transactionSpecialStatus"];
