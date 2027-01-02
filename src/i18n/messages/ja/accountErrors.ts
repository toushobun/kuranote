import type { LocaleMessages } from "../../localeMessagesType";

export const accountErrors = {
  accountError: {
    balanceInvalid:
      "現在の残高は、絶対値が 1 兆未満で小数点以下 2 桁までの数字にしてください。",
    adjustmentNoteInvalid: "残高調整のメモは 2000 文字以内にしてください。",
    accountInvalid: "口座の指定が正しくありません。",
    accountNotFound: "口座が存在しないか、削除されています。",
    archiveFailed:
      "口座を削除できませんでした。しばらくしてからもう一度お試しください。",
    createFailed:
      "口座を追加できませんでした。しばらくしてからもう一度お試しください。",
    currencyInvalid: "通貨は JPY のような大文字 3 文字にしてください。",
    currencyLocked: "この口座には取引の記録があるため、通貨は変更できません。",
    holderChanged:
      "口座の名義人がほかの人に変更されました。ページを再読み込みして名義人を選び直してください。",
    holderIdentityInvalid:
      "名義人に選べるのは、メンバー 1 人か招待待ちメンバー 1 人だけです。",
    holderInvalid: "口座の名義人はこの家計簿の有効なメンバーにしてください。",
    holderTooMany: "口座の名義人は 1 人だけ選べます。",
    initialBalanceInvalid:
      "初期残高は小数点以下 2 桁までの数字にしてください。",
    ledgerInvalid:
      "家計簿が存在しないか、停止されているか、アクセスできません。",
    nameDuplicate:
      "この家計簿には、同じ口座の種類・通貨・名義人で同じ名前の口座があります（大文字小文字は区別しません）。口座名を変えてください。",
    nameRequired: "口座名を入力してください。",
    permissionDenied: "口座を管理できるのは家計簿のオーナーか管理者だけです。",
    placeholderAlreadyClaimed:
      "選んだ招待待ちメンバーはすでに引き継がれています。名義人を選び直してください。",
    placeholderNotFound:
      "選んだ招待待ちメンバーは削除されました。名義人を選び直してください。",
    placeholderUnavailable:
      "選んだ招待待ちメンバーは引き継がれたか削除されました。名義人を選び直してください。",
    rateLoadFailed: "口座の為替レートを読み込めませんでした",
    cardLastDigitsInvalid:
      "カード番号下4桁は4桁の数字で、10件まで登録できます。",
    typeInvalid: "口座の種類が正しくありません。",
    updateFailed:
      "口座を更新できませんでした。しばらくしてからもう一度お試しください。",
  },
  accountLoadError: {
    holderUsersLoadFailed:
      "名義人のプロフィールを読み込めませんでした。しばらくしてからもう一度お試しください。",
    holdersLoadFailed:
      "口座の名義人を読み込めませんでした。しばらくしてからもう一度お試しください。",
    ledgerLoadFailed:
      "家計簿の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    listLoadFailed:
      "口座一覧を読み込めませんでした。しばらくしてからもう一度お試しください。",
    lookupFailed:
      "口座の情報を確認できませんでした。しばらくしてからもう一度お試しください。",
    memberDisplaySettingsLoadFailed:
      "メンバーの表示設定を読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberRoleInvalid:
      "メンバーのデータの形式が正しくありません。しばらくしてからもう一度お試しください。",
    membersLoadFailed:
      "メンバーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    summariesLoadFailed:
      "口座の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    transactionUsageLoadFailed:
      "口座の取引記録を確認できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["accountErrors"];
