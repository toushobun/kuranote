import type { LocaleMessages } from "../../localeMessagesType";

export const dataExportErrors = {
  dataExportError: {
    accountSeparator:
      "記録の口座名または名義人名にセミコロンが含まれているため書き出せません。名前を修正してからもう一度お試しください。",
    incompleteData:
      "取引データが不完全なため書き出せません。再読み込みしてもう一度お試しください。それでも失敗する場合は家計簿の管理者に連絡してください。",
    invalidScope: "書き出す期間と記録の種類を正しく選んでください。",
    exportFailed:
      "データを書き出せませんでした。しばらくしてからもう一度お試しください。",
    downloadFailed:
      "ファイルの作成またはダウンロードに失敗しました。もう一度お試しください。",
  },
} as const satisfies LocaleMessages["dataExportErrors"];
