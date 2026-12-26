import { receiptItemZhTerms } from "config/receiptItemZhTerms";

import { normalizeReceiptItemText } from "./receiptItemKeywordCategory";

const KANA =
  /[\u3041-\u3096\u309d-\u309f\u30a1-\u30fa\u30fc-\u30ff\uff66-\uff9f]/;
const KANA_READING = /\([\u3041-\u3096\u30a1-\u30fa\u30fc]+\)/g;
// 两个假名以内的词（なし、いか、たい…）容易是别的词的一部分，只在前后不是假名时才替换。
const SHORT_KANA_TERM = 2;

const terms = new Map<string, { zh: string; shortKana: boolean }>();
for (const [ja, zh] of receiptItemZhTerms) {
  const key = normalizeReceiptItemText(ja);
  if (!key || terms.has(key)) continue;
  terms.set(key, {
    zh,
    shortKana:
      [...ja].every((char) => KANA.test(char)) && key.length <= SHORT_KANA_TERM,
  });
}
// 长音等比较时会去掉，原文可能比词条长一点。
const maxTermLength =
  Math.max(...receiptItemZhTerms.map(([ja]) => ja.normalize("NFKC").length)) +
  2;

/**
 * 小票上的日文商品名翻成中文（按对照表最长词逐段替换）。
 * 查不到的部分保留原文（用户 2026-12-26 定：不要因为一个词不认识就整条留日文）。
 */
export function translateReceiptItemName(name: string) {
  // 「春菊(きくな)」这样括号里的读音，翻成中文后用不上。
  const text = name.normalize("NFKC").replace(KANA_READING, "");
  let result = "";
  let afterTerm = false;
  for (let index = 0; index < text.length; ) {
    const match = longestTermAt(text, index, afterTerm);
    afterTerm = !!match;
    if (match) {
      result += match.zh;
      index += match.length;
    } else {
      result += text[index];
      index += 1;
    }
  }
  return result;
}

/** 从 start 开始最长的词条；afterTerm=前面刚替换过一个词（「わさび|なし」这样的词界）。 */
function longestTermAt(
  text: string,
  start: number,
  afterTerm: boolean,
): { zh: string; length: number } | null {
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
    return { zh: term.zh, length };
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
