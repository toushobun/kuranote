/** 从小票 OCR 原文中取出的记账字段；认不出的字段为 null。 */
export type ReceiptFields = {
  /** 合计金额（整数日元）。 */
  total: number | null;
  /** 购买日期 YYYY-MM-DD。 */
  date: string | null;
  /** 时间 HH:MM。 */
  time: string | null;
  /** 适格请求书登録番号（T + 13 位数字）。 */
  registrationNumber: string | null;
  /** 店名（第一行像店名的文字，带分店名时拼在后面）。 */
  storeName: string | null;
};

// PP-OCRv5 有时把日文汉字认成简体字形，先换回日文字形再匹配。
const GLYPH_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/[录錄绿綠]/g, "録"],
  [/备/g, "番"],
  [/费/g, "費"],
  [/对/g, "対"],
  [/额/g, "額"],
  [/减/g, "減"],
  [/[収收]/g, "収"],
];

// 「合計」字距大时常被拆认成「合 言十」「合售十」等。
// 医院等的「請求金額」比「合計」更接近实付，先找它。
const BILLED_LABEL = /(?:請求金額|ご請求額|お支払金額)/;
export const TOTAL_LABEL =
  /合\s*(?:計|计|言\s*十|售\s*十|營\s*十|官\s*十|营\s*十)/;
export const SUBTOTAL_LABEL =
  /(?:小|税|対象|点数|保険外|保険)\s*(?:合\s*)?(?:計|计|言\s*十|官\s*十|营\s*十)|小\s*(?:叶|营十|官十)|獲得|ポイント/;
const PAYMENT_LABEL = /(?:支払|クレジット|電子マネー|金額)/;
// 「お買上商品数：12」「買上点数 30点」等是件数，不是金额。
const COUNT_LABEL = /(?:点数|商品数|\d\s*点)/;
const AMOUNT = /-?\d{1,3}(?: ?[,，.。] ?\d{3})+(?!\d)|-?\d+/g;
export const DATE =
  /(20\d{2})\s*[年/.\-]\s*(\d{1,2})\s*[月/.\-]\s*(\d{1,2})(?=\D|$|\d{1,2}\s*[:：])/;
// 医院、药局等常用和历：令和8年10月31日（令和元年=2019年）。
const REIWA_DATE =
  /令\s*和\s*(\d{1,2}|元)\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/;
const REIWA_FIRST_YEAR = 2018;
const TIME = /(\d{1,2})\s*[:：]\s*(\d{2})/;
export const REGISTRATION = /T\s*((?:\d\s*){13})(?!\d)/;
const NON_STORE_LINE =
  /(?:登録|番号|電話|TEL|Tel|〒|都|道|府|県|市|区|町|領\s*収|レシート|\d{2,}[-‐－]\d{2,}|20\d{2}\s*[年/])/;

export function normalizeReceiptText(text: string): string {
  return GLYPH_REPLACEMENTS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    text.normalize("NFKC"),
  );
}

export function parseAmount(raw: string): number | null {
  const digits = raw.replace(/[\s,，.。]/g, "");
  if (!/^-?\d+$/.test(digits)) return null;
  return Number(digits);
}

const YEN_AMOUNT = /[¥\\]\s*(-?\d{1,3}(?: ?[,，.。] ?\d{3})+(?!\d)|-?\d+)/g;

/** 行内的金额（带「¥」的优先），position 选第一个或最后一个。 */
function amountInLine(line: string, position: "first" | "last"): number | null {
  const yenAmounts = [...line.matchAll(YEN_AMOUNT)].map((match) => match[1]);
  const source =
    yenAmounts.length > 0 ? yenAmounts : (line.match(AMOUNT) ?? []);
  if (source.length === 0) return null;
  return parseAmount(
    position === "first" ? source[0] : source[source.length - 1],
  );
}

function findLabeledAmount(
  lines: string[],
  labelPattern: RegExp,
): number | null {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const label = labelPattern.exec(line);
    if (!label || SUBTOTAL_LABEL.test(line)) continue;
    // 两栏拼成一行时标签后面可能跟着别的金额，取标签之后的第一个。
    const afterLabel = line.slice(label.index + label[0].length);
    const amount =
      amountInLine(afterLabel, "first") ??
      amountInLine(lines[index + 1] ?? "", "first");
    if (amount !== null && amount > 0) return amount;
  }
  return null;
}

function findTotal(lines: string[]): number | null {
  const labeled =
    findLabeledAmount(lines, BILLED_LABEL) ??
    findLabeledAmount(lines, TOTAL_LABEL);
  if (labeled !== null) return labeled;
  // 没有「合計」行时，用支付行里出现最多的金额。
  const counts = new Map<number, number>();
  for (const line of lines) {
    if (!PAYMENT_LABEL.test(line) || COUNT_LABEL.test(line)) continue;
    const amount = amountInLine(line, "last");
    if (amount !== null && amount > 0)
      counts.set(amount, (counts.get(amount) ?? 0) + 1);
  }
  // 次数相同时取较大的金额（支付行里的零碎数字多是积分、找零）。
  let best: number | null = null;
  for (const [amount, count] of counts) {
    const bestCount = best === null ? 0 : (counts.get(best) ?? 0);
    if (
      best === null ||
      count > bestCount ||
      (count === bestCount && amount > best)
    ) {
      best = amount;
    }
  }
  return best;
}

/** 公历或令和日期，返回 [年, 月, 日] 与日期在行内结束的位置。 */
function matchDate(
  line: string,
): { parts: [string, string, string]; end: number } | null {
  const western = DATE.exec(line);
  if (western) {
    return {
      parts: [western[1], western[2], western[3]],
      end: western.index + western[0].length,
    };
  }
  const reiwa = REIWA_DATE.exec(line);
  if (!reiwa) return null;
  const era = reiwa[1] === "元" ? 1 : Number(reiwa[1]);
  return {
    parts: [String(REIWA_FIRST_YEAR + era), reiwa[2], reiwa[3]],
    end: reiwa.index + reiwa[0].length,
  };
}

function findDateTime(lines: string[]): Pick<ReceiptFields, "date" | "time"> {
  for (const line of lines) {
    const match = matchDate(line);
    if (!match) continue;
    const [year, month, day] = match.parts;
    const monthNumber = Number(month);
    const dayNumber = Number(day);
    if (monthNumber < 1 || monthNumber > 12 || dayNumber < 1 || dayNumber > 31)
      continue;
    const timeMatch = TIME.exec(line.slice(match.end));
    return {
      date: `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`,
      time: timeMatch
        ? `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}`
        : null,
    };
  }
  return { date: null, time: null };
}

function findRegistrationNumber(lines: string[]): string | null {
  for (const line of lines) {
    const match = REGISTRATION.exec(line);
    if (match) return `T${match[1].replace(/\s/g, "")}`;
  }
  return null;
}

function findStoreName(lines: string[]): string | null {
  const headLines = lines.slice(0, 8);
  const name = headLines.find(
    (line) =>
      !NON_STORE_LINE.test(line) && (line.match(/[\p{L}]/gu)?.length ?? 0) >= 3,
  );
  if (!name) return null;
  // 分店名只取行尾「…店」那一段（同一行常带地址或电话）。
  const branch = headLines
    .filter((line) => line !== name)
    .map((line) => /([^\s\d]+店)$/.exec(line)?.[1])
    .find((token) => token !== undefined);
  return branch ? `${name} ${branch}` : name;
}

/** 规范化后按行切开，去掉空行。 */
export function receiptLines(text: string): string[] {
  return normalizeReceiptText(text)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function extractReceiptFields(text: string): ReceiptFields {
  const lines = receiptLines(text);
  return {
    total: findTotal(lines),
    ...findDateTime(lines),
    registrationNumber: findRegistrationNumber(lines),
    storeName: findStoreName(lines),
  };
}
