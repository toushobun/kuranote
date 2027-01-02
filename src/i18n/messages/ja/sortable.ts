import type { LocaleMessages } from "../../localeMessagesType";

export const sortable = {
  handleLabel: "{name}の並び順を変更",
  instructions:
    "並べ替えボタンを押したままドラッグして順番を変えます。ドラッグ中に Escape キーでキャンセルできます。",
  announcements: {
    onDragStart: "並べ替えを開始しました。",
    onDragOver: "移動先で指を離すと並び順が確定します。",
    onDragEnd: "ドラッグを終了しました。",
    onDragCancel: "ドラッグをキャンセルしました。順番は変わっていません。",
  },
} as const satisfies LocaleMessages["sortable"];
