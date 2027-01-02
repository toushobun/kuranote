import type { LocaleMessages } from "../../localeMessagesType";

export const transactionSpecialStatus = {
  transactionSpecialStatusLabels: {
    pendingReimbursement: "精算待ち",
    reimbursed: "精算済み",
    reimbursementSurplus: "精算差益",
  },
} as const satisfies LocaleMessages["transactionSpecialStatus"];
