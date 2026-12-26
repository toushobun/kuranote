import type { ItemNoteCategory } from "internal/transaction/schema";

/** 拍照识别出的商品名与以前记过的明细备注比较时，相近度达到这个值就算同一件商品。 */
export const similarItemNameThreshold = 0.6;

// 去掉空白、括号、横线等，全角半角统一；OCR 常在这些地方认得不一样。
const IGNORED = /[\s()（）[\]【】「」\-‐－―・･.,、。'’`]/g;

function normalizeItemName(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(IGNORED, "");
}

function bigrams(text: string) {
  const chars = Array.from(text);
  const result = new Map<string, number>();
  for (let index = 0; index < chars.length - 1; index += 1) {
    const pair = chars[index] + chars[index + 1];
    result.set(pair, (result.get(pair) ?? 0) + 1);
  }
  return result;
}

/** 两个商品名的相近度（0～1，字符二元组的 Dice 系数）。 */
export function itemNameSimilarity(left: string, right: string) {
  const a = normalizeItemName(left);
  const b = normalizeItemName(right);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const leftPairs = bigrams(a);
  const rightPairs = bigrams(b);
  const total =
    [...leftPairs.values()].reduce((sum, count) => sum + count, 0) +
    [...rightPairs.values()].reduce((sum, count) => sum + count, 0);
  if (total === 0) return 0;
  let shared = 0;
  for (const [pair, count] of leftPairs)
    shared += Math.min(count, rightPairs.get(pair) ?? 0);
  return (2 * shared) / total;
}

type HistoryItem = { note: string | null; categoryId: string };

/**
 * 拍照记账带出分类（#1420）：
 * 1. 账本里记过完全相同备注的，用最近那条的分类（exact）；
 * 2. 否则在这个商家最近的明细里找备注最相近的（相近度 ≥ 0.6，同分取较新的）；
 * 3. 都没有的不返回，由调用方用 merchantCategoryId（这个商家最常用的分类）兜底。
 */
export function resolveReceiptItemCategories(
  notes: readonly string[],
  exact: readonly ItemNoteCategory[],
  merchantHistory: readonly HistoryItem[],
) {
  const exactByNote = new Map(
    exact.map((item) => [item.note, item.categoryId]),
  );
  const categories: ItemNoteCategory[] = [];
  for (const note of notes) {
    const exactCategory = exactByNote.get(note);
    if (exactCategory) {
      categories.push({ note, categoryId: exactCategory });
      continue;
    }
    let best: { score: number; categoryId: string } | null = null;
    for (const item of merchantHistory) {
      if (!item.note) continue;
      const score = itemNameSimilarity(note, item.note);
      if (score >= similarItemNameThreshold && (!best || score > best.score))
        best = { score, categoryId: item.categoryId };
    }
    if (best) categories.push({ note, categoryId: best.categoryId });
  }
  const counts = new Map<string, number>();
  for (const item of merchantHistory)
    counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
  const merchantCategoryId =
    [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { categories, merchantCategoryId };
}
