import {
  DATE,
  REGISTRATION,
  SUBTOTAL_LABEL,
  TOTAL_LABEL,
  parseAmount,
  receiptLines,
} from "./extractReceiptFields";

/** 小票上的一条商品。 */
export type ReceiptItem = {
  name: string;
  /** 整数日元；外税小票已按比例摊入税额。 */
  amount: number;
};

export type ReceiptItems = {
  items: ReceiptItem[];
  /** 明细加起来（摊入外税后）是否等于合计。 */
  matchesTotal: boolean;
};

// 明细区到「小計」「合計」「外税」「対象」等汇总行为止。
const SUMMARY_LINE =
  /(?:外\s*税|税\s*抜|税\s*込|対象|消費税|お預|釣|支払|クレジット|電子マネー)/;
// 「(2個 ×単98)」「3コ × 単5 ¥15」是数量说明行。
const QUANTITY_LINE = /[x×X]\s*[単单]|\d\s*[個コ点]\s*[x×X]/;
const DISCOUNT_LINE = /(?:割引|値引|引)/;
const TAX_LINE = /(?:外\s*税|税\s*抜|外\s*\d+\s*%|^(?!.*内).*消費税)/;
// 行尾金额：前面要有空格或「¥」「*」，后面可跟税率记号（※、米、軽）。
const TRAILING_AMOUNT =
  /(?:^|[\s¥\\*※])(-?\d{1,3}(?:\s?[,，.。]\s?\d{3})+|-?\d{1,6})\s*[※米*軽涨]?\s*$/;
const LEADING_MARKS =
  /^(?:[*※■□◆●・()（）]|外(?=\S)|\d{3,4}(?=\D)|[一ー-]\d*(?=\s))+\s*/;
const TRAILING_CODE = /\s*\d{8,}\s*$/;
// 外税不超过明细合计的 10%（再留一点四舍五入余量）。
const MAX_TAX_RATE = 0.11;

function cleanName(raw: string): string {
  return raw
    .replace(TRAILING_CODE, "")
    .replace(LEADING_MARKS, "")
    .replace(/[¥\\*※\s]+$/, "")
    .trim();
}

function hasName(text: string): boolean {
  return (text.match(/\p{L}/gu)?.length ?? 0) >= 2;
}

function trailingAmount(
  line: string,
): { amount: number; before: string } | null {
  const match = TRAILING_AMOUNT.exec(line);
  if (!match) return null;
  const amount = parseAmount(match[1]);
  if (amount === null) return null;
  return { amount, before: line.slice(0, match.index) };
}

function isSummary(line: string): boolean {
  return (
    SUMMARY_LINE.test(line) ||
    TOTAL_LABEL.test(line) ||
    SUBTOTAL_LABEL.test(line)
  );
}

/** 明细区从日期行（没有就从登録番号行）的下一行开始。 */
function itemsStart(lines: string[]): number {
  const dateIndex = lines.findIndex((line) => DATE.test(line));
  if (dateIndex >= 0) return dateIndex + 1;
  const registrationIndex = lines.findIndex((line) => REGISTRATION.test(line));
  return registrationIndex + 1;
}

function readItems(lines: string[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  // 名称和金额分两栏认出时，名称先排队，后面单独的金额行按顺序配对。
  let pendingNames: string[] = [];
  for (const line of lines.slice(itemsStart(lines))) {
    if (isSummary(line)) break;
    const found = trailingAmount(line);
    if (QUANTITY_LINE.test(line)) {
      // 名称单独一行、金额在数量行末尾时才用它；否则金额已在商品行上。
      const name = pendingNames.pop();
      if (name && found && found.amount > 0) {
        items.push({ name, amount: found.amount });
      }
      pendingNames = [];
      continue;
    }
    if (found && found.amount < 0) {
      // 「…シューケット 198 -40」商品和折扣同一行；单独的折扣行并进上一条。
      const inner = trailingAmount(found.before);
      const name = inner ? cleanName(inner.before) : "";
      if (inner && inner.amount > 0 && hasName(name)) {
        items.push({ name, amount: inner.amount + found.amount });
      } else if (items.length > 0 && DISCOUNT_LINE.test(line)) {
        items[items.length - 1].amount += found.amount;
      }
      continue;
    }
    if (found && found.amount > 0) {
      const name = cleanName(found.before);
      if (hasName(name)) {
        items.push({ name, amount: found.amount });
        pendingNames = [];
      } else if (pendingNames.length > 0) {
        items.push({ name: pendingNames.shift()!, amount: found.amount });
      }
      continue;
    }
    const name = cleanName(line);
    if (hasName(name) && !DISCOUNT_LINE.test(line)) pendingNames.push(name);
  }
  return items.filter((item) => item.amount > 0);
}

/** 按比例把差额摊进各条明细，最大余数法保证加起来正好等于 total。 */
function allocate(items: ReceiptItem[], total: number): ReceiptItem[] {
  const sum = items.reduce((acc, item) => acc + item.amount, 0);
  const exact = items.map((item) => (item.amount * total) / sum);
  const floored = exact.map(Math.floor);
  let remaining = total - floored.reduce((acc, value) => acc + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - floored[index] }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const { index } of order) {
    if (remaining <= 0) break;
    floored[index] += 1;
    remaining -= 1;
  }
  return items.map((item, index) => ({ ...item, amount: floored[index] }));
}

export function extractReceiptItems(
  text: string,
  total: number | null,
): ReceiptItems {
  const lines = receiptLines(text);
  const items = readItems(lines);
  const sum = items.reduce((acc, item) => acc + item.amount, 0);
  if (total === null || items.length === 0) {
    return { items, matchesTotal: false };
  }
  if (sum === total) return { items, matchesTotal: true };
  const tax = total - sum;
  const hasTaxLine = lines.some((line) => TAX_LINE.test(line));
  if (hasTaxLine && tax > 0 && tax <= sum * MAX_TAX_RATE) {
    return { items: allocate(items, total), matchesTotal: true };
  }
  return { items, matchesTotal: false };
}
