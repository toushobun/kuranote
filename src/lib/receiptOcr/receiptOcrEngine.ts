import type { PaddleOcrService } from "ppu-paddle-ocr/web";

import {
  type ReceiptFields,
  extractReceiptFields,
} from "./extractReceiptFields";
import { extractReceiptItems, type ReceiptItems } from "./extractReceiptItems";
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

export type ReceiptOcrResult = {
  text: string;
  fields: ReceiptFields;
  receiptItems: ReceiptItems;
  /** 识别前对照片做的旋转（度，顺时针）。 */
  rotationDegrees: number;
  /** 扶正后实际送去识别的图片，用来核对转正是否正确。 */
  previewUrl: string;
  durations: { prepareMs: number; recognizeMs: number };
};

let servicePromise: Promise<PaddleOcrService> | null = null;

/** 首次调用时下载模型并初始化，之后复用同一个实例。 */
export function loadReceiptOcr(): Promise<PaddleOcrService> {
  servicePromise ??= (async () => {
    const { PaddleOcrService: Service } = await import("ppu-paddle-ocr/web");
    const service = new Service({ model: RECEIPT_OCR_MODEL });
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
  const prepareStart = performance.now();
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
  const prepareMs = performance.now() - prepareStart;

  const recognizeStart = performance.now();
  let best: {
    score: number;
    degrees: number;
    canvas: HTMLCanvasElement;
    text: string;
  } | null = null;
  for (const degrees of candidates) {
    const canvas = rotateCanvas(photo, degrees);
    const result = await service.recognize(canvas);
    const score = confidenceScore(result.lines);
    if (!best || score > best.score)
      best = { score, degrees, canvas, text: result.text };
  }
  if (!best) throw new Error("no recognition candidate");
  const recognizeMs = performance.now() - recognizeStart;

  const fields = extractReceiptFields(best.text);
  return {
    text: best.text,
    fields,
    receiptItems: extractReceiptItems(best.text, fields.total),
    rotationDegrees: best.degrees,
    previewUrl: best.canvas.toDataURL("image/jpeg", 0.6),
    durations: { prepareMs, recognizeMs },
  };
}
