import type { LocaleMessages } from "../../localeMessagesType";

export const appUi = {
  editError: {
    retryLater: "しばらくしてからもう一度お試しください。",
    descriptionWithDigest: "{description}エラー番号：{digest}",
    pageTitle: "記録を編集",
    subtitle: "編集データの読み込み中にエラーが発生しました。",
    title: "編集データを読み込めませんでした",
    retry: "編集データを再読み込み",
  },
  tokenError: {
    backToHome: "ホームに戻る",
    reload: "再読み込み",
    description:
      "しばらくしてからもう一度お試しいただくか、家計簿の管理者に招待の再送を依頼してください。",
    title: "招待ページを読み込めません",
  },
  merchantsError: {
    retry: "再読み込み",
    description:
      "お店の情報を読み込めません。しばらくしてからもう一度お試しください。",
    title: "お店の情報を読み込めませんでした",
  },
  notFoundMessages: {
    title: "ページが見つかりません",
    backToTransactions: "記録一覧に戻る",
  },
  tokenLoading: {
    loading: "招待確認ページを読み込み中",
  },
  indexLoading: {
    loading: "データを読み込み中",
  },
  statisticsLoading: {
    loading: "データを読み込み中",
  },
  newLoading: {
    loading: "お店の追加ページを準備中です。しばらくお待ちください。",
  },
  pageRefreshing: "最新の情報を取得中",
  dashboardLoading: {
    loading: "データを読み込み中",
  },
} as const satisfies LocaleMessages["appUi"];
