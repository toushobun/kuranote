export type ReceiptTextBox = {
  text: string;
  box: { x: number; y: number; width: number; height: number };
};

/**
 * 把逐个识别的文字框按行拼回文字（每行左→右，行间换行）。
 *
 * 小票拍歪时左边商品名和右边金额高低差可能超过半行，按 y 直接分组会串行
 * （#1420 验收的 7-Eleven 小票）：先用同一行左右两框的高低差估出倾斜，
 * 按倾斜修正后的高度分行。
 */
export function groupReceiptLines(items: readonly ReceiptTextBox[]) {
  const boxes = items
    .filter((item) => item.text.trim())
    .map((item) => ({
      text: item.text.trim(),
      x: item.box.x,
      cx: item.box.x + item.box.width / 2,
      cy: item.box.y + item.box.height / 2,
      height: item.box.height,
    }));
  if (boxes.length === 0) return "";
  const lineHeight = median(boxes.map((box) => box.height));
  const slope = estimateSlope(boxes, lineHeight);
  const sorted = boxes
    .map((box) => ({ ...box, level: box.cy - slope * box.cx }))
    .sort((a, b) => a.level - b.level);
  const lines: (typeof sorted)[] = [];
  for (const box of sorted) {
    const line = lines.at(-1);
    const level = line && median(line.map((item) => item.level));
    if (line && level !== undefined && box.level - level < lineHeight / 2)
      line.push(box);
    else lines.push([box]);
  }
  return lines
    .map((line) =>
      line
        .sort((a, b) => a.x - b.x)
        .map((box) => box.text)
        .join(" "),
    )
    .join("\n");
}

/** 左右相隔较远、高度差在一行以内的两个框，取高低差/水平距离的中位数作为倾斜。 */
function estimateSlope(
  boxes: readonly { cx: number; cy: number }[],
  lineHeight: number,
) {
  const slopes: number[] = [];
  for (const a of boxes)
    for (const b of boxes) {
      const dx = b.cx - a.cx;
      const dy = b.cy - a.cy;
      if (dx > lineHeight * 4 && Math.abs(dy) < lineHeight * 0.9)
        slopes.push(dy / dx);
    }
  return slopes.length > 0 ? median(slopes) : 0;
}

function median(values: readonly number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
