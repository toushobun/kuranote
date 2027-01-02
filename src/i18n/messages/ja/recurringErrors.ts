import type { LocaleMessages } from "../../localeMessagesType";

export const recurringErrors = {
  recurringError: {
    inputInvalid: "定期記録の内容が不完全です。確認してから保存してください。",
    autoIncomplete: "自動記録には金額と明細の両方が必要です。",
    autoUnavailable:
      "削除済みのカテゴリ、口座、お店が含まれています。選び直してください。",
    loadFailed:
      "定期記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
    notFound: "この定期記録が見つかりません。",
    saveFailed:
      "保存できませんでした。しばらくしてからもう一度お試しください。",
    deleteFailed:
      "削除できませんでした。しばらくしてからもう一度お試しください。",
    forbidden: "この定期記録を変更する権限がありません。",
    occurrenceFailed:
      "操作に失敗しました。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["recurringErrors"];
