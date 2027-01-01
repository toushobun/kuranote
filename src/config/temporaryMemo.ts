import { merchantNoteMaxLength } from "config/merchantLimits";
import { translate } from "i18n/translate";

/** 与 20261216050000_create_temporary_memo.sql 中的限制保持一致。 */
export const temporaryMemoLimits = {
  /** 文字上限与商家备注共用同一个常量。 */
  contentMaxLength: merchantNoteMaxLength,
  fileMaxBytes: 50 * 1024 * 1024,
  fileNameMaxLength: 255,
} as const;

/** 与 temporary-memo-files bucket 的 allowed_mime_types 一致。 */
export const temporaryMemoFileMimeTypes = [
  "application/zip",
  "application/x-zip-compressed",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

export type TemporaryMemoFileMimeType =
  (typeof temporaryMemoFileMimeTypes)[number];

/** 浏览器没给出 MIME 类型时按扩展名补上。 */
export const temporaryMemoFileExtensionMimeTypes: Readonly<
  Record<string, TemporaryMemoFileMimeType>
> = {
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  zip: "application/zip",
};

export const temporaryMemoFileAccept = ".zip,application/zip,image/*";

const fileMaxMegabytes = temporaryMemoLimits.fileMaxBytes / 1024 / 1024;

export const temporaryMemoMessages = {
  title: translate("temporaryMemo.title"),
  backToProfile: translate("temporaryMemo.backToProfile"),
  loading: translate("temporaryMemo.loading"),
  textSectionLabel: translate("temporaryMemo.textSectionLabel"),
  contentLabel: translate("temporaryMemo.contentLabel"),
  contentHelper: (length: number) =>
    `${length} / ${temporaryMemoLimits.contentMaxLength}`,
  save: translate("temporaryMemo.save"),
  saving: translate("temporaryMemo.saving"),
  saveSuccess: translate("temporaryMemo.saveSuccess"),
  filesSectionLabel: translate("temporaryMemo.filesSectionLabel"),
  filesHint: translate("temporaryMemo.filesHint", {
    fileMaxMegabytes: String(fileMaxMegabytes),
  }),
  filesEmpty: translate("temporaryMemo.filesEmpty"),
  upload: translate("temporaryMemo.upload"),
  uploading: translate("temporaryMemo.uploading"),
  download: translate("temporaryMemo.download"),
  downloading: translate("temporaryMemo.downloading"),
  delete: translate("temporaryMemo.delete"),
  deleting: translate("temporaryMemo.deleting"),
  deleteConfirmTitle: translate("temporaryMemo.deleteConfirmTitle"),
  deleteConfirmMessage: (fileName: string) =>
    translate("temporaryMemo.deleteConfirmMessage", { fileName }),
  deleteConfirm: translate("temporaryMemo.deleteConfirm"),
  cancel: translate("temporaryMemo.cancel"),
  failureTitle: translate("temporaryMemo.failureTitle"),
  contentTooLong: translate("temporaryMemo.contentTooLong", {
    contentMaxLength: String(temporaryMemoLimits.contentMaxLength),
  }),
  saveFailed: translate("temporaryMemo.saveFailed"),
  loadFailed: translate("temporaryMemo.loadFailed"),
  fileTypeUnsupported: translate("temporaryMemo.fileTypeUnsupported"),
  fileTooLarge: translate("temporaryMemo.fileTooLarge", {
    fileMaxMegabytes: String(fileMaxMegabytes),
  }),
  fileEmpty: translate("temporaryMemo.fileEmpty"),
  fileNameTooLong: translate("temporaryMemo.fileNameTooLong", {
    fileNameMaxLength: String(temporaryMemoLimits.fileNameMaxLength),
  }),
  uploadFailed: translate("temporaryMemo.uploadFailed"),
  confirmFailed: translate("temporaryMemo.confirmFailed"),
  fileNotFound: translate("temporaryMemo.fileNotFound"),
  downloadFailed: translate("temporaryMemo.downloadFailed"),
  deleteFailed: translate("temporaryMemo.deleteFailed"),
} as const;
