import type { LocaleMessages } from "../../localeMessagesType";

export const listSelection = {
  clearAll: "すべて解除",
  delete: "{count} {unit}を削除",
  enter: "選択",
  exit: "選択を終了",
  selectAll: "すべて選択",
  selected: "{count} {unit}を選択中",
  listRowSwipe: {
    copy: "コピー",
    delete: "削除",
    deleteSuccess: "削除しました",
  },
} as const satisfies LocaleMessages["listSelection"];
