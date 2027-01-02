import type { LocaleMessages } from "../../localeMessagesType";

export const websiteIconErrors = {
  websiteIconError: {
    fetchFailed:
      "サイトのアイコンを取得できませんでした。URL を確認してもう一度お試しください。",
    redirectInvalid:
      "サイトアイコンの取得元を確認できませんでした。しばらくしてからもう一度お試しください。",
    websiteInvalid: "URL の形式が正しくありません。",
    credentialsNotAllowed: "URL にログイン情報を含めることはできません。",
    internalNetwork: "URL にローカルや内部ネットワークは指定できません。",
    notPublic: "公開されているサイトの URL を指定してください。",
  },
} as const satisfies LocaleMessages["websiteIconErrors"];
