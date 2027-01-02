import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSettingsErrors = {
  ledgerSettingsError: {
    deleteForbidden: "この家計簿を削除できるのはオーナーだけです。",
    deleteNotCompleted: "作成中の家計簿は「作成を中止」を使ってください。",
    deleteNameMismatch:
      "入力した家計簿の名前が一致しません。確認し直してください。",
    deleteFailed:
      "家計簿を削除できませんでした。しばらくしてからもう一度お試しください。",
    deleteImpactFailed:
      "削除の影響を確認できませんでした。しばらくしてからもう一度お試しください。",
    currencyInvalid: "基本通貨は JPY のような大文字 3 文字にしてください。",
    displayNameRequired: "この家計簿でのニックネームを入力してください。",
    displayNameTooLong:
      "この家計簿でのニックネームは 100 文字以内で入力してください。",
    ledgerInvalid: "家計簿の指定が正しくありません。",
    memberInvalid: "メンバーの指定が正しくありません。",
    multiAccountPaymentHasRecords:
      "複数の口座を使った記録がまだあります。それらを 1 つの口座に変えてからこの機能をオフにしてください。",
    permissionDenied: "この家計簿やメンバーの設定を変更する権限がありません。",
    roleInvalid: "メンバーの権限の指定が正しくありません。",
    specialStatusHasActiveItems:
      "返金・精算の紐づけや精算中の明細がまだあります。処理を終えてからこの機能をオフにしてください。",
    updateFailed:
      "家計簿の設定を保存できませんでした。内容を確認して、しばらくしてからもう一度お試しください。",
  },
  ledgerSettingsLoadError: {
    ledgerLoadFailed:
      "家計簿の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberDisplaySettingsLoadFailed:
      "メンバーの表示設定を読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberProfilesLoadFailed:
      "メンバーのプロフィールを読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberRoleInvalid:
      "メンバーのデータの形式が正しくありません。しばらくしてからもう一度お試しください。",
    memberRoleLoadFailed:
      "メンバーの権限を読み込めませんでした。しばらくしてからもう一度お試しください。",
    membersLoadFailed:
      "メンバーを読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  ledgerSettingsWriteError: {
    baseSettingsUpdateFailed:
      "家計簿の設定を保存できませんでした。しばらくしてからもう一度お試しください。",
    memberSettingsUpdateFailed:
      "メンバーの設定を保存できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["ledgerSettingsErrors"];
