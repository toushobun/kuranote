import type { PaddleOcrService } from "ppu-paddle-ocr/web";

import {
  type ReceiptFields,
  extractReceiptFields,
} from "./extractReceiptFields";
import { estimateSkewDegrees, isSideways } from "./receiptImageAngle";

// 模型随 npm 包发布（Apache-2.0），由 jsDelivr 提供，首次下载后浏览器缓存。
const MODEL_BASE_URL =
  "https://cdn.jsdelivr.net/npm/pdfmarkdown-ppocrv5-models@1.0.0";
const RECEIPT_OCR_MODEL = {
  detection: `${MODEL_BASE_URL}/detection/PP-OCRv5_mobile_det_infer.ort`,
  recognition: `${MODEL_BASE_URL}/recognition/PP-OCRv5_mobile_rec_infer.onnx`,
  charactersDictionary: `${MODEL_BASE_URL}/recognition/ppocrv5_dict.txt`,
};

// 小图放大两倍（小字更容易认出），大图缩到长边 2400px（控制手机内存与耗时）。
const SMALL_IMAGE_LONG_SIDE = 1600;
const MAX_LONG_SIDE = 2400;
const SKEW_SAMPLE_LONG_SIDE = 1000;

export type ReceiptOcrResult = {
  text: string;
  fields: ReceiptFields;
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

async function drawPhoto(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const longSide = Math.max(bitmap.width, bitmap.height);
  const scale =
    longSide < SMALL_IMAGE_LONG_SIDE
      ? 2
      : Math.min(1, MAX_LONG_SIDE / longSide);
  const { canvas, context } = createCanvas(
    bitmap.width * scale,
    bitmap.height * scale,
  );
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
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
  const photo = await drawPhoto(file);
  const { boxes } = await service.detect(photo);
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

  return {
    text: best.text,
    fields: extractReceiptFields(best.text),
    rotationDegrees: best.degrees,
    previewUrl: best.canvas.toDataURL("image/jpeg", 0.6),
    durations: { prepareMs, recognizeMs },
  };
}
