import type { LocaleMessages } from "../../localeMessagesType";

export const sharedErrors = {
  sharedError: {
    notFound: "リクエストされたリソースが見つかりません。",
    authRequired: "ログインしてください。",
    internalError:
      "サーバーで不明なエラーが発生しました。しばらくしてからもう一度お試しください。",
    originInvalid: "リクエスト元が正しくありません。",
    validationInvalid: "リクエストの内容が正しくありません。",
  },
} as const satisfies LocaleMessages["sharedErrors"];
