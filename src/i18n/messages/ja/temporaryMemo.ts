import type { LocaleMessages } from "../../localeMessagesType";

export const temporaryMemo = {
  title: "一時メモ",
  backToProfile: "マイページに戻る",
  loading: "一時メモを読み込み中",
  textSectionLabel: "テキスト",
  contentLabel: "メモの内容",
  save: "保存",
  saving: "保存中…",
  saveSuccess: "保存しました",
  filesSectionLabel: "ファイル",
  filesHint: "ZIP ファイルと画像に対応、1 ファイル {fileMaxMegabytes}MB まで",
  filesEmpty: "ファイルはまだありません",
  upload: "ファイルをアップロード",
  uploading: "アップロード中…",
  download: "ダウンロード",
  downloading: "準備中…",
  delete: "削除",
  deleting: "削除中…",
  deleteConfirmTitle: "このファイルを削除しますか？",
  deleteConfirmMessage: "「{fileName}」は削除すると元に戻せません。",
  deleteConfirm: "削除",
  cancel: "キャンセル",
  failureTitle: "操作に失敗しました",
  contentTooLong: "テキストは {contentMaxLength} 文字以内にしてください。",
  saveFailed: "保存できませんでした。しばらくしてからもう一度お試しください。",
  loadFailed:
    "一時メモを読み込めませんでした。しばらくしてからもう一度お試しください。",
  fileTypeUnsupported: "アップロードできるのは ZIP ファイルか画像だけです。",
  fileTooLarge: "ファイルは {fileMaxMegabytes}MB 以下にしてください。",
  fileEmpty: "空のファイルはアップロードできません。",
  fileNameTooLong: "ファイル名は {fileNameMaxLength} 文字以内にしてください。",
  uploadFailed:
    "ファイルをアップロードできませんでした。もう一度お試しください。",
  confirmFailed:
    "ファイルのアップロードが完了していません。もう一度お試しください。",
  fileNotFound: "ファイルが存在しないか、削除されています。",
  downloadFailed:
    "ファイルをダウンロードできませんでした。しばらくしてからもう一度お試しください。",
  deleteFailed:
    "ファイルを削除できませんでした。しばらくしてからもう一度お試しください。",
} as const satisfies LocaleMessages["temporaryMemo"];
