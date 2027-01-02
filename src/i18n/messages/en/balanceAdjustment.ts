import type { LocaleMessages } from "../../localeMessagesType";

export const balanceAdjustment = {
  title: "Balance adjustment",
  failureTitle: "Operation failed",
  noteLabel: "Balance adjustment note",
  increase: "Increase by",
  decrease: "Decrease by",
  amount: "Adjustment amount",
  increaseTag: "Balance adjustment · Increase",
  decreaseTag: "Balance adjustment · Decrease",
  save: "Save changes",
  remove: "Delete",
  deleteTitle: "Delete balance adjustment",
  deleteDescription: "The account balance will be restored after deletion.",
  invalidBalance: "Enter a valid balance with up to two decimal places.",
} as const satisfies LocaleMessages["balanceAdjustment"];
