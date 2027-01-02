import type { LocaleMessages } from "../../localeMessagesType";

export const merchantPreset = {
  chooserTitle: "お店を追加",
  fromPreset: "プリセットから追加",
  manual: "手動で追加",
  title: "プリセットからお店を追加",
  noTemplate: "使えるお店のプリセットがありません",
  close: "閉じる",
  cancel: "キャンセル",
  submit: "{count} 件のお店を追加",
  success: "{count} 件のお店を追加しました",
  failureTitle: "追加できませんでした",
  loading: "プリセットのお店を読み込み中…",
  loadFailureTitle: "読み込めませんでした",
  nameMatch: {
    title: "プリセットに「{name}」があります",
    fill: "フォームに入力",
    add: "そのまま追加",
    dismiss: "プリセットを使わない",
  },
  checklist: {
    added: "追加済み",
    groupCheckboxLabel: "「{name}」のお店をすべて選択",
    groupSelectedCount:
      "{selected} / {total}{addedPresent, select, true { · 追加済み {added}} other {}}",
  },
} as const satisfies LocaleMessages["merchantPreset"];
