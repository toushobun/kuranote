export type TextBox = { x: number; y: number; width: number; height: number };

const REGION_MARGIN = 0.04;
const MIN_REGION_BOXES = 5;
// 与其余文字框相隔超过「文字高度 × 6」的框当作照片里的零散文字（海报、手机界面等）丢掉。
const ISOLATED_GAP_LINES = 6;

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** 沿一个方向把两端与主体隔得太远的框去掉。 */
function dropIsolated(
  boxes: TextBox[],
  start: (box: TextBox) => number,
  end: (box: TextBox) => number,
  gap: number,
) {
  const sorted = [...boxes].sort((a, b) => start(a) - start(b));
  let first = 0;
  let last = sorted.length - 1;
  while (first < last && start(sorted[first + 1]) - end(sorted[first]) > gap)
    first += 1;
  const byEnd = sorted.slice(first).sort((a, b) => end(a) - end(b));
  last = byEnd.length - 1;
  while (last > 0 && start(byEnd[last]) - end(byEnd[last - 1]) > gap) last -= 1;
  return byEnd.slice(0, last + 1);
}

/** 文字集中的区域，四周留 4% 余白；文字框太少时返回 null，表示用整张照片。 */
export function textRegion(
  boxes: readonly TextBox[],
  imageWidth: number,
  imageHeight: number,
): TextBox | null {
  if (boxes.length < MIN_REGION_BOXES) return null;
  const lineSize = median(boxes.map((box) => Math.min(box.width, box.height)));
  const gap = lineSize * ISOLATED_GAP_LINES;
  const kept = dropIsolated(
    dropIsolated(
      [...boxes],
      (box) => box.y,
      (box) => box.y + box.height,
      gap,
    ),
    (box) => box.x,
    (box) => box.x + box.width,
    gap,
  );
  const left = Math.min(...kept.map((box) => box.x));
  const top = Math.min(...kept.map((box) => box.y));
  const right = Math.max(...kept.map((box) => box.x + box.width));
  const bottom = Math.max(...kept.map((box) => box.y + box.height));
  const marginX = (right - left) * REGION_MARGIN;
  const marginY = (bottom - top) * REGION_MARGIN;
  const x = Math.max(0, left - marginX);
  const y = Math.max(0, top - marginY);
  return {
    x,
    y,
    width: Math.min(imageWidth, right + marginX) - x,
    height: Math.min(imageHeight, bottom + marginY) - y,
  };
}

const SIDEWAYS_RATIO = 1.5;

/**
 * 照片是否横拿（文字行竖着）。
 * 小票是等宽字，像素投影横竖都有规律，所以用 OCR 检出的文字框形状判断：按面积加权，竖长框多就是横拿。
 */
export function isSideways(boxes: readonly TextBox[]): boolean {
  let tallArea = 0;
  let wideArea = 0;
  for (const { width, height } of boxes) {
    const area = width * height;
    if (height > width * SIDEWAYS_RATIO) tallArea += area;
    else if (width > height * SIDEWAYS_RATIO) wideArea += area;
  }
  return tallArea > wideArea;
}

const LOCAL_WINDOW = 12;
const INK_CONTRAST = 35;
const PAPER_BRIGHTNESS = 150;
const MAX_SKEW = 15;
const SKEW_STEP = 0.5;

/** 用积分图求局部平均亮度，取「比周围暗、且周围是白纸」的像素当作文字。 */
function collectInkPoints(
  gray: Uint8ClampedArray,
  width: number,
  height: number,
) {
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      rowSum += gray[y * width + x];
      integral[(y + 1) * stride + x + 1] =
        integral[y * stride + x + 1] + rowSum;
    }
  }
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - LOCAL_WINDOW);
    const bottom = Math.min(height, y + LOCAL_WINDOW + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - LOCAL_WINDOW);
      const right = Math.min(width, x + LOCAL_WINDOW + 1);
      const sum =
        integral[bottom * stride + right] -
        integral[top * stride + right] -
        integral[bottom * stride + left] +
        integral[top * stride + left];
      const mean = sum / ((bottom - top) * (right - left));
      if (
        mean > PAPER_BRIGHTNESS &&
        mean - gray[y * width + x] > INK_CONTRAST
      ) {
        xs.push(x);
        ys.push(y);
      }
    }
  }
  return { xs, ys };
}

/** 把文字像素投影到旋转后的纵轴上；文字行越整齐，各行像素越集中，平方和越大。 */
function projectionScore(xs: number[], ys: number[], degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const bins = new Map<number, number>();
  for (let index = 0; index < xs.length; index += 1) {
    const row = Math.round(ys[index] * cos - xs[index] * sin);
    bins.set(row, (bins.get(row) ?? 0) + 1);
  }
  let score = 0;
  for (const count of bins.values()) score += count * count;
  return score;
}

/**
 * 推算文字行的倾斜角（度，范围 ±15°）：图片逆时针转这个角度即可扶正。
 * gray 为已转正方向（文字行大致水平）的灰度图。
 */
export function estimateSkewDegrees(
  gray: Uint8ClampedArray,
  width: number,
  height: number,
): number {
  const { xs, ys } = collectInkPoints(gray, width, height);
  let best = { score: -1, degrees: 0 };
  for (let skew = -MAX_SKEW; skew <= MAX_SKEW; skew += SKEW_STEP) {
    const score = projectionScore(xs, ys, skew);
    if (score > best.score) best = { score, degrees: skew };
  }
  return best.degrees;
}
