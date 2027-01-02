import type { LocaleMessages } from "../../localeMessagesType";

export const activityLogErrors = {
  activityLogError: {
    loadFailed:
      "操作履歴を読み込めませんでした。しばらくしてからもう一度お試しください。",
    notFound: "この操作履歴が見つかりません。",
    undoDone: "この操作はすでに取り消されています。",
    undoExpired: "7 日を過ぎたため取り消せません。",
    undoFailed:
      "取り消せませんでした。しばらくしてからもう一度お試しください。",
    undoForbidden: "この操作を取り消す権限がありません。",
    undoUnavailable: "関連する記録がその後変更されたため取り消せません。",
  },
} as const satisfies LocaleMessages["activityLogErrors"];
