import type { LocaleMessages } from "../../localeMessagesType";

export const balanceAdjustment = {
  title: "残高調整",
  failureTitle: "操作に失敗しました",
  noteLabel: "残高調整のメモ",
  increase: "増加",
  decrease: "減少",
  amount: "調整額",
  increaseTag: "残高調整 · 増加",
  decreaseTag: "残高調整 · 減少",
  save: "変更を保存",
  remove: "削除",
  deleteTitle: "残高調整を削除",
  deleteDescription: "削除すると口座残高が元に戻ります。",
  invalidBalance: "小数点以下 2 桁までの正しい残高を入力してください。",
} as const satisfies LocaleMessages["balanceAdjustment"];
