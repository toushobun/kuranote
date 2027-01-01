/** 拍照记账 AI 识别（#1517）：手机端压缩照片与服务端限制。 */
export const receiptAiLimits = {
  /** 手机端压缩后长边（小票细长，太小会认不清小字）。 */
  maxDimension: 2000,
  quality: 0.8,
  /** base64 后的最大长度（约 3MB 图片）。 */
  maxImageBase64Length: 4_000_000,
  /** 传给 AI 选的分类最多几个。 */
  maxCategories: 300,
  /** 手机端等 AI 的上限，超时退回本地识别。 */
  clientTimeoutMs: 25_000,
  /** 服务端等 Gemini 的上限。 */
  serverTimeoutMs: 20_000,
} as const;

export const receiptAiDefaultModel = "gemini-2.5-flash-lite";
