import type { PaddleOcrService } from "ppu-paddle-ocr/web";

import {
  type ReceiptFields,
  extractReceiptFields,
} from "./extractReceiptFields";
import { extractReceiptItems, type ReceiptItems } from "./extractReceiptItems";
import { groupReceiptLines } from "./groupReceiptLines";
import {
  estimateSkewDegrees,
  isSideways,
  textRegion,
} from "./receiptImageAngle";

// 模型随 npm 包发布（Apache-2.0），由 jsDelivr 提供，首次下载后浏览器缓存。
const MODEL_BASE_URL =
  "https://cdn.jsdelivr.net/npm/pdfmarkdown-ppocrv5-models@1.0.0";
const RECEIPT_OCR_MODEL = {
  detection: `${MODEL_BASE_URL}/detection/PP-OCRv5_mobile_det_infer.ort`,
  recognition: `${MODEL_BASE_URL}/recognition/PP-OCRv5_mobile_rec_infer.onnx`,
  charactersDictionary: `${MODEL_BASE_URL}/recognition/ppocrv5_dict.txt`,
};

// 送去识别的图长边上限 2400px（控制手机内存与耗时）；小票在照片里偏小时裁出来最多放大 2 倍。
const MAX_LONG_SIDE = 2400;
const MAX_UPSCALE = 2;
const SKEW_SAMPLE_LONG_SIDE = 1000;
const MIN_CONFIDENCE = 0.3;

export type ReceiptOcrResult = {
  /** 识别出的全文（按行）。 */
  text: string;
  fields: ReceiptFields;
  receiptItems: ReceiptItems;
};

let servicePromise: Promise<PaddleOcrService> | null = null;

/** 首次调用时下载模型并初始化，之后复用同一个实例。 */
export function loadReceiptOcr(): Promise<PaddleOcrService> {
  servicePromise ??= (async () => {
    const { PaddleOcrService: Service } = await import("ppu-paddle-ocr/web");
    // 检测按送去识别的图原样大小做（默认会缩到约 3/4），小票行距密时缩小后上下两行会被框成一个。
    const service = new Service({
      model: RECEIPT_OCR_MODEL,
      detection: { maxSideLength: MAX_LONG_SIDE },
    });
    await service.initialize();
    return service;
  })().catch((error: unknown) => {
    servicePromise = null;
    throw error;
  });
  return servicePromise;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("canvas 2d context unavailable");
  return { canvas, context };
}

/** 以图片中心为轴顺时针旋转，空出的角落填白色。 */
function rotateCanvas(source: HTMLCanvasElement, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians));
  const cos = Math.abs(Math.cos(radians));
  const { canvas, context } = createCanvas(
    source.width * cos + source.height * sin,
    source.width * sin + source.height * cos,
  );
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(radians);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

function grayscaleSample(source: HTMLCanvasElement) {
  const scale = Math.min(
    1,
    SKEW_SAMPLE_LONG_SIDE / Math.max(source.width, source.height),
  );
  const { canvas, context } = createCanvas(
    source.width * scale,
    source.height * scale,
  );
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const gray = new Uint8ClampedArray(canvas.width * canvas.height);
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4;
    gray[index] =
      (data[offset] * 299 + data[offset + 1] * 587 + data[offset + 2] * 114) /
      1000;
  }
  return { gray, width: canvas.width, height: canvas.height };
}

type Region = { x: number; y: number; width: number; height: number };

/** 把照片的 region 部分画到新 canvas 上，长边不超过 MAX_LONG_SIDE、放大不超过 MAX_UPSCALE 倍。 */
function drawRegion(bitmap: ImageBitmap, region: Region) {
  const scale = Math.min(
    MAX_UPSCALE,
    MAX_LONG_SIDE / Math.max(region.width, region.height),
  );
  const { canvas, context } = createCanvas(
    region.width * scale,
    region.height * scale,
  );
  context.drawImage(
    bitmap,
    region.x,
    region.y,
    region.width,
    region.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return { canvas, scale };
}

function confidenceScore(
  lines: ReadonlyArray<ReadonlyArray<{ text: string; confidence: number }>>,
) {
  return lines
    .flat()
    .reduce((sum, item) => sum + item.confidence * item.text.length, 0);
}

export async function recognizeReceipt(file: Blob): Promise<ReceiptOcrResult> {
  const service = await loadReceiptOcr();
  const bitmap = await createImageBitmap(file);
  const whole = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
  const overview = drawRegion(bitmap, whole);
  const { boxes } = await service.detect(overview.canvas);
  // 只保留有文字的那一块（小票在照片里偏小时，裁出来放大后小字更容易认出）。
  const found = textRegion(
    boxes,
    overview.canvas.width,
    overview.canvas.height,
  );
  const photo = found
    ? drawRegion(bitmap, {
        x: found.x / overview.scale,
        y: found.y / overview.scale,
        width: found.width / overview.scale,
        height: found.height / overview.scale,
      }).canvas
    : overview.canvas;
  bitmap.close();
  // 横拿的照片先顺时针转 90°；转反了（270°）的情况在识别后比较置信度再决定。
  const quarterTurn = isSideways(boxes) ? 90 : 0;
  const upright = quarterTurn === 0 ? photo : rotateCanvas(photo, quarterTurn);
  const sample = grayscaleSample(upright);
  const skew = estimateSkewDegrees(sample.gray, sample.width, sample.height);
  const candidates = [quarterTurn - skew];
  if (quarterTurn !== 0) candidates.push(quarterTurn + 180 - skew);
  let best: { score: number; text: string } | null = null;
  for (const degrees of candidates) {
    const canvas = rotateCanvas(photo, degrees);
    // 逐框识别、自己分行：库按 y 分行，小票拍歪时会把上下两行拼进同一张图认成乱码。
    // 半角片假名的商品名置信度常在 0.3～0.5，默认 0.5 会丢掉整行商品名。
    const result = await service.recognize(canvas, {
      strategy: "per-box",
      flatten: true,
      minimumConfidence: MIN_CONFIDENCE,
    });
    const score = confidenceScore([result.results]);
    if (!best || score > best.score)
      best = { score, text: groupReceiptLines(result.results) };
  }
  if (!best) throw new Error("no recognition candidate");
  const fields = extractReceiptFields(best.text);
  return {
    text: best.text,
    fields,
    receiptItems: extractReceiptItems(best.text, fields.total),
  };
}
