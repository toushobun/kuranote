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
  get title() {
    return translate("temporaryMemo.title");
  },
  get backToProfile() {
    return translate("temporaryMemo.backToProfile");
  },
  get loading() {
    return translate("temporaryMemo.loading");
  },
  get textSectionLabel() {
    return translate("temporaryMemo.textSectionLabel");
  },
  get contentLabel() {
    return translate("temporaryMemo.contentLabel");
  },
  contentHelper: (length: number) =>
    `${length} / ${temporaryMemoLimits.contentMaxLength}`,
  get save() {
    return translate("temporaryMemo.save");
  },
  get saving() {
    return translate("temporaryMemo.saving");
  },
  get saveSuccess() {
    return translate("temporaryMemo.saveSuccess");
  },
  get filesSectionLabel() {
    return translate("temporaryMemo.filesSectionLabel");
  },
  get filesHint() {
    return translate("temporaryMemo.filesHint", {
      fileMaxMegabytes: String(fileMaxMegabytes),
    });
  },
  get filesEmpty() {
    return translate("temporaryMemo.filesEmpty");
  },
  get upload() {
    return translate("temporaryMemo.upload");
  },
  get uploading() {
    return translate("temporaryMemo.uploading");
  },
  get download() {
    return translate("temporaryMemo.download");
  },
  get downloading() {
    return translate("temporaryMemo.downloading");
  },
  get delete() {
    return translate("temporaryMemo.delete");
  },
  get deleting() {
    return translate("temporaryMemo.deleting");
  },
  get deleteConfirmTitle() {
    return translate("temporaryMemo.deleteConfirmTitle");
  },
  deleteConfirmMessage: (fileName: string) =>
    translate("temporaryMemo.deleteConfirmMessage", { fileName }),
  get deleteConfirm() {
    return translate("temporaryMemo.deleteConfirm");
  },
  get cancel() {
    return translate("temporaryMemo.cancel");
  },
  get failureTitle() {
    return translate("temporaryMemo.failureTitle");
  },
  get contentTooLong() {
    return translate("temporaryMemo.contentTooLong", {
      contentMaxLength: String(temporaryMemoLimits.contentMaxLength),
    });
  },
  get saveFailed() {
    return translate("temporaryMemo.saveFailed");
  },
  get loadFailed() {
    return translate("temporaryMemo.loadFailed");
  },
  get fileTypeUnsupported() {
    return translate("temporaryMemo.fileTypeUnsupported");
  },
  get fileTooLarge() {
    return translate("temporaryMemo.fileTooLarge", {
      fileMaxMegabytes: String(fileMaxMegabytes),
    });
  },
  get fileEmpty() {
    return translate("temporaryMemo.fileEmpty");
  },
  get fileNameTooLong() {
    return translate("temporaryMemo.fileNameTooLong", {
      fileNameMaxLength: String(temporaryMemoLimits.fileNameMaxLength),
    });
  },
  get uploadFailed() {
    return translate("temporaryMemo.uploadFailed");
  },
  get confirmFailed() {
    return translate("temporaryMemo.confirmFailed");
  },
  get fileNotFound() {
    return translate("temporaryMemo.fileNotFound");
  },
  get downloadFailed() {
    return translate("temporaryMemo.downloadFailed");
  },
  get deleteFailed() {
    return translate("temporaryMemo.deleteFailed");
  },
} as const;
