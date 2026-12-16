import { merchantNoteMaxLength } from "config/merchantLimits";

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
  title: "临时备忘录",
  subtitle: "临时放文字和文件，只有自己能看到",
  backToProfile: "返回个人主页",
  loading: "临时备忘录加载中",
  textSectionLabel: "文字",
  contentLabel: "备忘内容",
  contentHelper: (length: number) =>
    `${length} / ${temporaryMemoLimits.contentMaxLength}`,
  save: "保存",
  saving: "保存中…",
  saveSuccess: "已保存",
  filesSectionLabel: "文件",
  filesHint: `支持 ZIP 压缩包和图片，单个文件 ${fileMaxMegabytes}MB 以下`,
  filesEmpty: "还没有文件",
  upload: "上传文件",
  uploading: "上传中…",
  download: "下载",
  downloading: "准备中…",
  delete: "删除",
  deleting: "删除中…",
  deleteConfirmTitle: "删除这个文件？",
  deleteConfirmMessage: (fileName: string) => `「${fileName}」删除后无法恢复。`,
  deleteConfirm: "删除",
  cancel: "取消",
  failureTitle: "操作失败",
  contentTooLong: `文字不能超过 ${temporaryMemoLimits.contentMaxLength} 个字。`,
  saveFailed: "保存失败，请稍后重试。",
  loadFailed: "临时备忘录读取失败，请稍后重试。",
  fileTypeUnsupported: "只能上传 ZIP 压缩包或图片。",
  fileTooLarge: `文件不能超过 ${fileMaxMegabytes}MB。`,
  fileEmpty: "不能上传空文件。",
  fileNameTooLong: `文件名不能超过 ${temporaryMemoLimits.fileNameMaxLength} 个字符。`,
  uploadFailed: "文件上传失败，请重试。",
  confirmFailed: "文件上传未完成，请重试。",
  fileNotFound: "文件不存在或已删除。",
  downloadFailed: "文件下载失败，请稍后重试。",
  deleteFailed: "文件删除失败，请稍后重试。",
} as const;
