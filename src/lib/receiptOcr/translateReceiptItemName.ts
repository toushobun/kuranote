import {
  receiptItemZhModifiers,
  receiptItemZhTerms,
} from "config/receiptItemZhTerms";
import {
  receiptItemBrands,
  receiptProductTerms,
} from "config/receiptProductTerms";

import {
  fixReceiptItemMisreads,
  fuzzyVariants,
  normalizeReceiptItemText,
} from "./receiptItemKeywordCategory";

const KANA =
  /[\u3041-\u3096\u309d-\u309f\u30a1-\u30fa\u30fc-\u30ff\uff66-\uff9f]/;
// 没认出的假名、汉字：有这些就说明商品名里有查不到的词。
const MEANINGFUL = /[\u3041-\u3096\u30a1-\u30fa\u3400-\u9fff\uff66-\uff9d]/;
// OCR 常把边框、印章认成括号引号。
const STRAY_MARKS = /[「」『』]/g;
// 量词认丢后剩在末尾的数字（「4コ」→「4」）。
const TRAILING_COUNT = /(?<=[\u3040-\u30ff\u4e00-\u9fff])\d+$/;
const KANA_READING = /\([\u3041-\u3096\u30a1-\u30fa\u30fc]+\)/g;
// 两个假名以内的词（なし、いか、たい…）容易是别的词的一部分，只在前后不是假名时才替换。
const SHORT_KANA_TERM = 2;

type TermKind = "product" | "brand" | "modifier";
type Term = { zh: string; kind: TermKind; shortKana: boolean };

// 同一个写法先放的优先：厂家名 > 逐词对照（写法更具体，如「超爽」）> 商品种类（「啤酒」）> 修饰词。
const entries: (readonly [ja: string, zh: string, kind: TermKind])[] = [
  ...receiptItemBrands.map(([ja, zh]) => [ja, zh, "brand"] as const),
  ...receiptItemZhTerms.map(([ja, zh]) => [ja, zh, "product"] as const),
  ...receiptProductTerms.flatMap(({ zh, names }) =>
    names.map((ja) => [ja, zh, "product"] as const),
  ),
  ...receiptItemZhModifiers.map(([ja, zh]) => [ja, zh, "modifier"] as const),
];

const terms = new Map<string, Term>();
for (const [ja, zh, kind] of entries) {
  const key = normalizeReceiptItemText(ja);
  if (!key || terms.has(key)) continue;
  terms.set(key, {
    zh,
    kind,
    shortKana:
      [...ja].every((char) => KANA.test(char)) && key.length <= SHORT_KANA_TERM,
  });
}
// 长音等比较时会去掉，原文可能比词条长一点。
const maxTermLength =
  Math.max(...entries.map(([ja]) => ja.normalize("NFKC").length)) + 2;

// OCR 认丢一个字时也能对上的商品词（「ブルガリア」认成「ルガリア」）：只收 5 个字以上的商品词。
const fuzzyTerms = new Map<string, Term>();
for (const [key, term] of terms) {
  if (term.kind !== "product") continue;
  for (const variant of fuzzyVariants(key))
    if (!terms.has(variant) && !fuzzyTerms.has(variant))
      fuzzyTerms.set(variant, term);
}
const maxFuzzyLength = Math.max(
  0,
  ...[...fuzzyTerms.keys()].map((key) => key.length),
);

type Segment = { text: string; term: Term | null };

/**
 * 小票上的日文商品名写成中文备注（按对照表最长词逐段替换）。
 *
 * 整条都认出来（剩下的只有数字、英文、符号）时照常翻译，如「国产猪五花边角切片」；
 * 有查不到的词时不写半中半日，只写认出的商品词（「xx猪肉xx」→「猪肉」，用户 2026-12-26 定），
 * 一个商品词都没有就返回空（不写备注）。
 */
export function translateReceiptItemName(name: string) {
  const segments = splitTerms(
    fixReceiptItemMisreads(name)
      .replace(KANA_READING, "")
      .replace(STRAY_MARKS, ""),
  );
  const complete = segments.every(
    (segment) => segment.term || !MEANINGFUL.test(segment.text),
  );
  if (complete) {
    // 只认出厂家名（「森永」「明治」）不算，不写备注。
    const named = segments.flatMap((segment) =>
      segment.term && segment.term.kind !== "modifier" ? [segment.term] : [],
    );
    if (named.length > 0 && named.every((term) => term.kind === "brand"))
      return "";
    return segments
      .map((segment) => segment.term?.zh ?? segment.text)
      .join("")
      .trim()
      .replace(TRAILING_COUNT, "");
  }
  // 认不全时只写认出的商品词；只认出厂家名也不写。
  const found = segments.flatMap((segment) => {
    if (segment.term)
      return segment.term.kind === "modifier" ? [] : [segment.term];
    return fuzzyTermsIn(segment.text);
  });
  if (found.every((term) => term.kind === "brand")) return "";
  return [...new Set(found.map((term) => term.zh))].join("");
}

/** 没对上词条的一段里，认丢一个字的商品词（从长到短、不重叠）。 */
function fuzzyTermsIn(text: string): Term[] {
  const normalized = normalizeReceiptItemText(text);
  const found: Term[] = [];
  for (let start = 0; start < normalized.length; ) {
    let matched = 0;
    for (
      let length = Math.min(maxFuzzyLength, normalized.length - start);
      length >= 4;
      length -= 1
    ) {
      const term = fuzzyTerms.get(normalized.slice(start, start + length));
      if (!term) continue;
      found.push(term);
      matched = length;
      break;
    }
    start += matched || 1;
  }
  return found;
}

function splitTerms(text: string): Segment[] {
  const segments: Segment[] = [];
  let afterTerm = false;
  for (let index = 0; index < text.length; ) {
    const match = longestTermAt(text, index, afterTerm);
    afterTerm = !!match;
    if (match) {
      segments.push({
        text: text.slice(index, index + match.length),
        term: match.term,
      });
      index += match.length;
    } else {
      const last = segments.at(-1);
      if (last && !last.term) last.text += text[index];
      else segments.push({ text: text[index]!, term: null });
      index += 1;
    }
  }
  return segments;
}

/** 从 start 开始最长的词条；afterTerm=前面刚替换过一个词（「わさび|なし」这样的词界）。 */
function longestTermAt(
  text: string,
  start: number,
  afterTerm: boolean,
): { term: Term; length: number } | null {
  for (
    let length = Math.min(maxTermLength, text.length - start);
    length > 0;
    length -= 1
  ) {
    const slice = text.slice(start, start + length);
    // 词条比较时忽略空白，但别把词前后的空格一起吞掉。
    if (/^\s|\s$/.test(slice)) continue;
    const term = terms.get(normalizeReceiptItemText(slice));
    if (!term) continue;
    if (term.shortKana && !isWordBoundary(text, start, length, afterTerm))
      continue;
    return { term, length };
  }
  return null;
}

function isWordBoundary(
  text: string,
  start: number,
  length: number,
  afterTerm: boolean,
) {
  const end = start + length;
  const before = afterTerm || !KANA.test(text[start - 1] ?? "");
  const after =
    !KANA.test(text[end] ?? "") || longestTermAt(text, end, true) !== null;
  return before && after;
}
