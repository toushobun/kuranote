import type { LocaleMessages } from "../../localeMessagesType";

export const unsavedChanges = {
  title: "未保存の変更",
  description: "変更内容が保存されていません。保存しますか？",
  discardDescription: "変更内容が保存されていません。変更を破棄しますか？",
  continueEditing: "編集を続ける",
  discard: "変更を破棄",
  saveAndExit: "保存して閉じる",
  saveSuccess: "保存しました",
} as const satisfies LocaleMessages["unsavedChanges"];
