/** 小票本地识别试验页文案。 */
export const receiptOcrLabMessages = {
  title: "小票识别试验",
  modelNotice: "首次使用需下载约 21MB 识别模型",
  pickPhoto: "拍照或选照片",
  recognizing: "识别中…",
  total: "合计",
  date: "日期",
  time: "时间",
  storeName: "店名",
  registrationNumber: "登録番号",
  notRecognized: "未认出",
  rotation: "旋转",
  durations: (prepareSeconds: string, recognizeSeconds: string) =>
    `准备 ${prepareSeconds} 秒 · 识别 ${recognizeSeconds} 秒`,
  items: "明细",
  noItems: "没认出明细",
  tax: "税费",
  itemsMismatch: "明细与合计对不上",
  rawText: "识别原文",
  previewAlt: "扶正后的照片",
  failed: (reason: string) => `识别失败：${reason}`,
} as const;
