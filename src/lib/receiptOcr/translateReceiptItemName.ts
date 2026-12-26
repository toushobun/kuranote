import {
  receiptItemZhModifiers,
  receiptItemZhTerms,
} from "config/receiptItemZhTerms";

import { normalizeReceiptItemText } from "./receiptItemKeywordCategory";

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

type Term = { zh: string; modifier: boolean; shortKana: boolean };

const terms = new Map<string, Term>();
for (const [list, modifier] of [
  [receiptItemZhTerms, false],
  [receiptItemZhModifiers, true],
] as const)
  for (const [ja, zh] of list) {
    const key = normalizeReceiptItemText(ja);
    if (!key || terms.has(key)) continue;
    terms.set(key, {
      zh,
      modifier,
      shortKana:
        [...ja].every((char) => KANA.test(char)) &&
        key.length <= SHORT_KANA_TERM,
    });
  }
// 长音等比较时会去掉，原文可能比词条长一点。
const maxTermLength =
  Math.max(
    ...[...receiptItemZhTerms, ...receiptItemZhModifiers].map(
      ([ja]) => ja.normalize("NFKC").length,
    ),
  ) + 2;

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
    name.normalize("NFKC").replace(KANA_READING, "").replace(STRAY_MARKS, ""),
  );
  const complete = segments.every(
    (segment) => segment.term || !MEANINGFUL.test(segment.text),
  );
  if (complete)
    return segments
      .map((segment) => segment.term?.zh ?? segment.text)
      .join("")
      .trim()
      .replace(TRAILING_COUNT, "");
  return segments
    .flatMap((segment) =>
      segment.term && !segment.term.modifier ? [segment.term.zh] : [],
    )
    .join("");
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
