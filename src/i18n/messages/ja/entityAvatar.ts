import type { LocaleMessages } from "../../localeMessagesType";

export const entityAvatar = {
  clear: "文字アイコンにする",
  error: "アイコンを取得できませんでした",
  errorHelper: "URL を確認するか、文字アイコンをそのまま使ってください。",
  fetch: "アイコンを取得",
  loading: "サイトのアイコンを取得中…",
  success: "アイコンを取得しました",
  change: "アイコンを変更",
  close: "アイコンの変更を閉じる",
  tabsLabel: "アイコンの種類",
  tabIcon: "アイコン",
  tabImage: "画像",
  tabUrl: "URL",
  searchPlaceholder: "アイコンを検索（例：銀行、カフェ）",
  pickImage: "写真から選ぶ",
  pickImagePending: "処理中…",
  pasteImage: "コピーした画像を貼り付け",
  pasteImagePending: "貼り付け中…",
  pasteEmpty: "クリップボードに画像がありません。",
  pasteUnavailable: "クリップボードを読み取れません。写真から選んでください。",
  imageUnreadable: "画像を読み込めませんでした。別の画像を選んでください。",
  imageUrlLabel: "画像の URL",
  imageUrlPlaceholder: "https://…/logo.png",
  useImageUrl: "この画像を使う",
  useImageUrlPending: "読み込み中…",
  errors: {
    imageFetchFailed:
      "この画像を取得できませんでした。画像の URL か確認してください。",
    imageInvalid: "画像を読み込めませんでした。別の画像を選んでください。",
    imageUrlInvalid: "画像の URL の形式が正しくありません。",
    storageFailed:
      "画像を保存できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["entityAvatar"];
