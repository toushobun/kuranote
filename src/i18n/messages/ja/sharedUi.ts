import type { LocaleMessages } from "../../localeMessagesType";

export const sharedUi = {
  ItemIconField: {
    currentIcon: "現在の{fieldLabel}：{iconLabel}",
    title: "アイコンを選ぶ",
    searchLabel: "アイコンを検索",
    all: "すべて",
    selectIcon: "{label}のアイコンを選ぶ",
    cancel: "キャンセル",
    confirm: "決定",
  },
  GroupedIconPicker: {
    currentIcon: "現在の{fieldLabel}：{iconLabel}",
    title: "アイコンを選ぶ",
    searchLabel: "アイコンを検索",
    iconCount: "{count} 個のアイコン",
    selectIcon: "{label}のアイコンを選ぶ",
    cancel: "キャンセル",
    confirm: "決定",
  },
  useInstantSetting: {
    failure: "保存できませんでした",
    success: "保存しました",
  },
  OperationFeedbackDialogs: {
    cancel: "キャンセル",
    confirm: "確認",
    delete: "削除",
    close: "閉じる",
  },
  ErrorState: {
    description:
      "しばらくしてからもう一度お試しいただくか、前のページに戻ってやり直してください。",
    title: "エラーが発生しました",
    retry: "再試行",
  },
  StepProgress: {
    completed: "完了",
    upcoming: "未着手",
  },
  SearchIllustration: {
    empty: "検索結果なしのイラスト",
    guide: "検索ガイドのイラスト",
  },
  LoadingState: {
    description: "データを読み込んでいます。しばらくお待ちください。",
    title: "読み込み中",
  },
} as const satisfies LocaleMessages["sharedUi"];
