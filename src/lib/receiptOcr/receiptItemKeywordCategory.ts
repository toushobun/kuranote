import {
  receiptItemKeywordRules,
  type ReceiptItemKeywordRule,
} from "config/receiptItemKeywords";
import type { TransactionCategoryOption } from "types/transactions";

type KeywordCategoryOption = Pick<
  TransactionCategoryOption,
  "id" | "name" | "iconName" | "parentId" | "systemKey" | "type"
>;

// 长音、中点、空白 OCR 常漏常多，比较时去掉；汉字「一」常被认成长音（「キリンー番搾り」），一起去掉。
const IGNORED = /[\s\-‐－―ー・･一]/g;
const KATAKANA = /[\u30a1-\u30f6]/g;
const VOICED_MARKS = /[\u3099\u309a]/g;
const SMALL_KANA = /[ぁぃぅぇぉっゃゅょゎ]/g;

/**
 * 商品名、关键词比较前统一写法：全半角、大小写、片假名→平假名，
 * 并去掉浊点半浊点（OCR 常把「ピ」认成「ビ」）、小假名改大写，长音和空白也去掉。
 */
export function normalizeReceiptItemText(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(KATAKANA, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))
    .normalize("NFD")
    .replace(VOICED_MARKS, "")
    .normalize("NFC")
    .replace(SMALL_KANA, (char) => String.fromCharCode(char.charCodeAt(0) + 1))
    .replace(IGNORED, "");
}

const normalizedRules = receiptItemKeywordRules.map((rule) => ({
  rule,
  // length 按原写法算（「コーヒー」去掉长音后只剩 2 个字，不能输给「アイス」）。
  keywords: rule.keywords.map((keyword) => ({
    text: normalizeReceiptItemText(keyword),
    length: keyword.normalize("NFKC").length,
  })),
  names: rule.names.map(normalizeReceiptItemText),
}));

type KeywordMatch = {
  entry: (typeof normalizedRules)[number];
  length: number;
  end: number;
};

/** 商品名里命中的规则：关键词越长越优先；一样长时取靠后的（日文复合词中心词在后，如「オレンジジュース」）。 */
function matchRules(itemName: string): KeywordMatch[] {
  const text = normalizeReceiptItemText(itemName);
  const matches: KeywordMatch[] = [];
  for (const entry of normalizedRules) {
    let best: KeywordMatch | null = null;
    for (const keyword of entry.keywords) {
      const index = text.lastIndexOf(keyword.text);
      if (index < 0) continue;
      const match = {
        entry,
        length: keyword.length,
        end: index + keyword.text.length,
      };
      if (!best || compareMatches(match, best) < 0) best = match;
    }
    if (best) matches.push(best);
  }
  return matches.sort(compareMatches);
}

function compareMatches(a: KeywordMatch, b: KeywordMatch) {
  return b.length - a.length || b.end - a.end;
}

/** 规则对应到账本里的哪个分类：图标和名称都对上 > 只有图标（按规则顺序）> 只有名称；同档小分类优先。 */
function findRuleCategory(
  { rule, names }: { rule: ReceiptItemKeywordRule; names: string[] },
  categories: readonly KeywordCategoryOption[],
) {
  let best: { id: string; score: number } | null = null;
  for (const category of categories) {
    if (category.type !== "expense" || category.systemKey) continue;
    const iconIndex = category.iconName
      ? rule.icons.indexOf(
          category.iconName as ReceiptItemKeywordRule["icons"][number],
        )
      : -1;
    const categoryName = normalizeReceiptItemText(category.name);
    const nameHit = names.some((name) => categoryName.includes(name));
    if (iconIndex < 0 && !nameHit) continue;
    const tier =
      iconIndex >= 0 && nameHit
        ? 0
        : iconIndex >= 0
          ? 1 + iconIndex
          : 1 + rule.icons.length;
    const score = tier * 2 + (category.parentId ? 0 : 1);
    if (!best || score < best.score) best = { id: category.id, score };
  }
  return best?.id ?? null;
}

/**
 * 按内置关键词词典猜商品的分类（拍照记账，没记过的商品也能猜一部分）。
 * 猜不出、或账本里没有对应的分类时返回 null。
 */
export function guessReceiptItemCategory(
  itemName: string,
  categories: readonly KeywordCategoryOption[],
): string | null {
  for (const { entry } of matchRules(itemName)) {
    const categoryId = findRuleCategory(entry, categories);
    if (categoryId) return categoryId;
  }
  return null;
}
