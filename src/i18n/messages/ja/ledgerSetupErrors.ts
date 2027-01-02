import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSetupErrors = {
  ledgerSetupError: {
    hasMembers:
      "この家計簿にはほかのメンバーか招待があるため、作成を中止できません。",
    hasTransactions:
      "この家計簿には取引データがあるため、作成を中止できません。",
    regionMismatch:
      "暮らしている地域が変わりました。作成の進み具合を確認し直してください。",
    regionRequired: "主に暮らしている地域を選んでください。",
    draftInvalid:
      "作成の進み具合の形式が正しくありません。もう一度操作してください。",
    draftTooLarge:
      "作成の進み具合の内容が多すぎます。選択を減らしてもう一度お試しください。",
    inProgressExists:
      "作成途中の家計簿があります。先にその作成を続けてください。",
    notFound: "作成中の家計簿が存在しないか、アクセスできません。",
    notInProgress: "この家計簿は作成済みです。",
    payloadInvalid:
      "作成内容が正しくありません。戻って確認してからもう一度お試しください。",
    stepInvalid: "作成の手順が正しくありません。もう一度操作してください。",
    conflict:
      "家計簿の下書きが別のページで変更されました。このページの入力を残したまま、最新の進み具合を開き直してからもう一度お試しください。",
    templateOutdated:
      "プリセットの内容が更新されました。確認し直してください。",
  },
  ledgerSetupLoadError: {
    defaultCategoriesLoadFailed:
      "初期カテゴリを読み込めませんでした。しばらくしてからもう一度お試しください。",
    inviteMembersLoadFailed:
      "招待メンバーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    loadFailed:
      "作成中の家計簿を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  ledgerSetupWriteError: {
    abandonFailed:
      "作成を中止できませんでした。しばらくしてからもう一度お試しください。",
    completeFailed:
      "家計簿の作成を完了できませんでした。しばらくしてからもう一度お試しください。",
    draftSaveFailed:
      "作成の進み具合を保存できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["ledgerSetupErrors"];
