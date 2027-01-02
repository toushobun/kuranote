import type { LocaleMessages } from "../../localeMessagesType";

export const transactionAttachment = {
  invalid: "写真の情報が正しくありません。選び直してください。",
  imageDecodeFailed: "この写真を読み込めません。別の画像を選んでください。",
  sizeExceeded: "写真が大きすぎます。別の写真を選んでください。",
  uploadFailed: "写真をアップロードできませんでした。もう一度お試しください。",
  confirmFailed:
    "写真のアップロードが完了していません。もう一度お試しください。",
  loadFailed:
    "写真を読み込めませんでした。しばらくしてからもう一度お試しください。",
  deleteFailed:
    "写真を外せませんでした。しばらくしてからもう一度お試しください。",
  recordUnavailable: "記録が存在しないか、削除されています。",
  noPermission: "この記録の写真を操作する権限がありません。",
  maxCount: "写真は {max} 枚まで",
  photoSection: "写真",
  photoAdd: "写真を追加",
  photoAddShort: "追加",
  photoEmptyHint: "{max} 枚まで",
  photoUploading: "写真をアップロード中…",
  photoRetry: "再試行",
  photoRemove: "写真を外す",
  enterRecord: "記録を開く",
  previousPhoto: "前の写真",
  nextPhoto: "次の写真",
  photoPreview: "写真を見る",
  photoLoading: "写真を読み込み中…",
  photoSaveAlbum: "写真に保存",
  photoShareTitle: "レシートの写真",
  photoClose: "写真のプレビューを閉じる",
  photoUploadBlock:
    "アップロードに失敗した写真があります。再試行するか外してから保存してください。",
} as const satisfies LocaleMessages["transactionAttachment"];
