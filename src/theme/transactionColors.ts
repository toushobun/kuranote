export const transactionIncomeColor = "#d64b4b";
export const transactionExpenseColor = "#3f7f46";
/** 收支方向的文字色与浅底色，跟随用户的收支配色设定。 */
export const transactionFlowColors = {
  expense: {
    background: "var(--user-theme-negative-bg)",
    text: "var(--user-theme-negative-amount)",
  },
  income: {
    background: "var(--user-theme-income-bg)",
    text: "var(--user-theme-income-amount)",
  },
} as const;

export const transactionAccentColor = "var(--user-theme-tx-accent)";
export const transactionSummaryBackgroundColor =
  "var(--user-theme-tx-summary-bg)";
export const transactionAvatarBackgroundColor =
  "var(--user-theme-tx-avatar-bg)";
export const transactionMonthNavigationBackgroundColor =
  "var(--user-theme-tx-nav-bg)";
export const transactionBorderColor = "var(--user-theme-tx-border)";
