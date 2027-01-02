import type { LocaleMessages } from "../../localeMessagesType";

export const transactionBusinessBadge = {
  transactionBusinessBadgeConfig: {
    pendingReimbursement: {
      description: "この支出は精算中で、まだ精算されていない金額があります",
      label: "精算待ち",
    },
    reimbursed: {
      description: "この支出は精算収入で精算済みです",
      label: "精算済み",
    },
    surplus: {
      description:
        "この返金・精算は元の支出を超えており、超えた分は収入になります",
      label: "差益",
    },
    refunded: {
      description: "この支出は返金収入で相殺済みです",
      label: "返金済み",
    },
    settled: {
      description: "この支出は返金と精算の収入で相殺済みです",
      label: "精算完了",
    },
    refundOffset: {
      description: "この支出のうち返金で相殺された金額",
      label: "返金相殺",
    },
    reimbursementOffset: {
      description: "この支出のうち精算で相殺された金額",
      label: "精算相殺",
    },
    refundIncome: {
      description: "この収入は返金による相殺の元です",
      label: "返金収入",
    },
    reimbursementIncome: {
      description: "この収入は精算による相殺の元です",
      label: "精算収入",
    },
  },
} as const satisfies LocaleMessages["transactionBusinessBadge"];
