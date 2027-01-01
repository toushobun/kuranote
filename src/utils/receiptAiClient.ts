import { receiptAiLimits } from "config/receiptAi";
import { transactionEntryApiPaths } from "config/paths";
import type { ReceiptAiRecognition } from "internal/transaction";
import { compressImage } from "utils/imageCompression";

/** 传给 AI 选的分类：id + 「大分类›小分类」。 */
export type ReceiptAiCategory = { id: string; name: string };

async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  // 分段转字符串，避免大图一次展开参数过多。
  for (let index = 0; index < bytes.length; index += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

/**
 * #1517：照片交给服务端 AI 识别。没配置 AI、超时、出错或返回格式不对时返回 null，
 * 调用方退回本地识别。
 */
export async function recognizeReceiptWithAi(
  file: Blob,
  ledgerId: string,
  categories: readonly ReceiptAiCategory[],
): Promise<ReceiptAiRecognition | null> {
  try {
    const { blob } = await compressImage(file, {
      maxDimension: receiptAiLimits.maxDimension,
      mimeType: "image/jpeg",
      quality: receiptAiLimits.quality,
    });
    const response = await fetch(
      transactionEntryApiPaths.receiptAiRecognitions,
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          ledgerId,
          image: await toBase64(blob),
          mimeType: "image/jpeg",
          categories: categories.slice(0, receiptAiLimits.maxCategories),
        }),
        signal: AbortSignal.timeout(receiptAiLimits.clientTimeoutMs),
      },
    );
    if (!response.ok) return null;
    const result = (await response.json()) as ReceiptAiRecognition;
    return Array.isArray(result?.items) ? result : null;
  } catch {
    return null;
  }
}
