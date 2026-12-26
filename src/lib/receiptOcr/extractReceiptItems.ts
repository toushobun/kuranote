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
  /** 整数日元，照小票上的价格。 */
  amount: number;
  /** 买了 2 个以上时的数量（数量说明行里的「2個」「3コ」）。 */
  quantity?: number;
};

export type ReceiptItems = {
  items: ReceiptItem[];
  /** 外税小票合计比明细多出的税额，记成单独一条「税费」明细；没有则为 0。 */
  tax: number;
  /** 明细加税费是否等于合计。 */
  matchesTotal: boolean;
};

// 明细区到「小計」「合計」「外税」「対象」等汇总行为止。
const SUMMARY_LINE =
  /(?:外\s*税|税\s*抜|税\s*込|対象|消費税|お預|釣|支払|クレジット|電子マネー)/;
// 「(2個 ×単98)」「3コ × 単5 ¥15」是数量说明行。
const QUANTITY_LINE = /[x×X]\s*[単单]|\d\s*[個コ点]\s*[x×X]/;
const QUANTITY_COUNT = /(\d+)\s*[個コ点]/;
const DISCOUNT_LINE = /(?:割引|値引|引)/;
const TAX_LINE = /(?:外\s*税|税\s*抜|外\s*\d+\s*%|^(?!.*内).*消費税)/;
// 行尾金额：前面要有空格或「¥」「*」，后面可跟税率记号（※、米、軽）。
const TRAILING_AMOUNT =
  /(?:^|[\s¥\\*※])(-?\d{1,3}(?:\s?[,，.。]\s?\d{3})+|-?\d{1,6})\s*[※米*軽涨]?\s*$/;
// 「(加熱1,580」这种千分位金额紧贴在文字后面（中间没有空格）。
const GLUED_AMOUNT = /(\d{1,3}(?:[,，]\d{3})+)\s*[※米*軽涨]?\s*$/;
// 商品名后面跟着的「割引1 20%」「20%」不是名称的一部分。
const TRAILING_DISCOUNT_NOTE = /\s*(?:(?:割引|値引)\S*.*|\d{1,2}\s*%)\s*$/;
const LEADING_MARKS =
  /^(?:[*※■□◆●・()（）]|外(?=\S)|\d{3,4}(?=\D)|\d?\s*0\d{3}(?=\D)|[一ー-]\d*(?=\s))+\s*/;
const TRAILING_CODE = /\s*\d{8,}\s*$/;
// 外税不超过明细合计的 10%（再留一点四舍五入余量）。
const MAX_TAX_RATE = 0.11;

function cleanName(raw: string): string {
  return raw
    .replace(TRAILING_DISCOUNT_NOTE, "")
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
  const match = TRAILING_AMOUNT.exec(line) ?? GLUED_AMOUNT.exec(line);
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
      const count = Number(QUANTITY_COUNT.exec(line)?.[1] ?? 0);
      const quantity = count > 1 ? { quantity: count } : {};
      const name = pendingNames.pop();
      if (name && found && found.amount > 0) {
        items.push({ name, amount: found.amount, ...quantity });
      } else if (!name && items.length > 0) {
        Object.assign(items[items.length - 1], quantity);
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
      } else if (
        items.length > 0 &&
        (DISCOUNT_LINE.test(line) || !hasName(cleanName(found.before)))
      ) {
        // 单独的折扣行，或只剩「-120」一个数（「割引」被认到别的行）。
        items[items.length - 1].amount += found.amount;
      }
      continue;
    }
    if (found && found.amount > 0) {
      // 上一条的折扣被认到这一行前面：「牡蛎グラタン 割引1 20% -80 598」。
      const discount = trailingAmount(found.before);
      if (discount && discount.amount < 0 && items.length > 0) {
        items[items.length - 1].amount += discount.amount;
        found.before = discount.before;
      }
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

// 金额后面跟着的英文字（小票边上的装饰、广告字被拼进同一行，如「*460 7-Elever」）。
const TRAILING_NOISE = /(\*?[¥￥]?\d[\d,，]*)(?:\s+\S*[A-Za-z]{3,}\S*)+$/;

function stripTrailingNoise(line: string) {
  return line.replace(TRAILING_NOISE, "$1");
}

export function extractReceiptItems(
  text: string,
  total: number | null,
): ReceiptItems {
  const lines = receiptLines(text).map(stripTrailingNoise);
  const items = readItems(lines);
  const sum = items.reduce((acc, item) => acc + item.amount, 0);
  if (total === null || items.length === 0) {
    return { items, tax: 0, matchesTotal: false };
  }
  if (sum === total) return { items, tax: 0, matchesTotal: true };
  const tax = total - sum;
  const hasTaxLine = lines.some((line) => TAX_LINE.test(line));
  if (hasTaxLine && tax > 0 && tax <= sum * MAX_TAX_RATE) {
    return { items, tax, matchesTotal: true };
  }
  return { items, tax: 0, matchesTotal: false };
}
