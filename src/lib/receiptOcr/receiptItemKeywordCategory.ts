import {
  receiptItemKeywordRules,
  type ReceiptItemKeywordRule,
} from "config/receiptItemKeywords";
import type { KuraItemIconName } from "config/kuraItemIcons";
import type { TransactionCategoryOption } from "types/transactions";

type KeywordCategoryOption = Pick<
  TransactionCategoryOption,
  "id" | "name" | "iconName" | "parentId" | "systemKey" | "type"
>;

// 长音、中点、空白 OCR 常漏常多，比较时去掉；汉字「一」常被认成长音（「キリンー番搾り」），一起去掉。
const IGNORED = /[\s\-‐－―ー・･一]/g;

// OCR 常把「丼」认成「井」（「親子井」）：前面是假名汉字、后面到头或是空白数字符号的「井」当「丼」，
// 「井村屋」这种开头的、「福井県」这种后面还有字的不动。
const DON_MISREAD =
  /(?<=[\u3041-\u30ff\u3400-\u9fff\uff66-\uff9f])井(?=$|[\s\d()*/.,、。])/g;
// 便利店购物袋按尺寸一个个卖（「レジ袋 弁当1枚」「レジ袋 大1枚」），「レジ」常被认错（「30ジ袋」）。
const SHOPPING_BAG =
  /(?<!ゴミ|ごみ|ポリ|保存|指定)袋\s*(?:弁当|特大|大|中|小|LL|L|M|S)\s*1\s*枚/i;

/** 商品名里 OCR 常见的认错先改回来（翻译备注、猜分类前用）。 */
export function fixReceiptItemMisreads(name: string) {
  const text = name.normalize("NFKC");
  if (SHOPPING_BAG.test(text)) return "レジ袋";
  return text.replace(DON_MISREAD, "丼");
}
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

// 5 个字以上的词，OCR 认丢一个字也算对上（「ブルガリア」认成「ルガリア」）。
const FUZZY_MIN_LENGTH = 5;

// 去掉头尾一个字容易变成别的词（「スプライト」→「フライト」），6 个字以上才允许。
const FUZZY_EDGE_MIN_LENGTH = 6;

// 8 个字以上的长词（「ブルガリアフローズン」）认丢两个字也算（「ルガリアフローン」）。
const FUZZY_TWO_MIN_LENGTH = 8;

/** 统一写法后的词去掉一个字（长词两个字）的各种写法；短词不做（太容易误中）。 */
export function fuzzyVariants(normalized: string): string[] {
  const chars = [...normalized];
  if (chars.length < FUZZY_MIN_LENGTH) return [];
  const one = deleteOne(chars, chars.length >= FUZZY_EDGE_MIN_LENGTH);
  const two =
    chars.length >= FUZZY_TWO_MIN_LENGTH
      ? one.flatMap((variant) => deleteOne(variant, true))
      : [];
  return [...new Set([...one, ...two].map((variant) => variant.join("")))];
}

function deleteOne(chars: readonly string[], edges: boolean): string[][] {
  return chars.flatMap((_, index) =>
    !edges && (index === 0 || index === chars.length - 1)
      ? []
      : [[...chars.slice(0, index), ...chars.slice(index + 1)]],
  );
}

const normalizedRules = receiptItemKeywordRules.map((rule) => ({
  rule,
  // length 按原写法算（「コーヒー」去掉长音后只剩 2 个字，不能输给「アイス」）。
  keywords: rule.keywords.map((keyword) => {
    const text = normalizeReceiptItemText(keyword);
    return {
      text,
      length: keyword.normalize("NFKC").length,
      variants: fuzzyVariants(text),
    };
  }),
  names: rule.names.map(normalizeReceiptItemText),
  fallbackNames: (rule.fallbackNames ?? []).map(normalizeReceiptItemText),
}));

type KeywordMatch = {
  entry: (typeof normalizedRules)[number];
  length: number;
  end: number;
  fuzzy?: boolean;
};

/** 商品名里命中的规则：完整命中优先于认丢一个字；再按关键词越长越优先；一样长时取靠后的（日文复合词中心词在后，如「オレンジジュース」）。 */
function matchRules(itemName: string): KeywordMatch[] {
  const text = normalizeReceiptItemText(fixReceiptItemMisreads(itemName));
  const matches: KeywordMatch[] = [];
  for (const entry of normalizedRules) {
    let best: KeywordMatch | null = null;
    for (const keyword of entry.keywords) {
      const match =
        exactMatch(entry, keyword, text) ?? fuzzyMatch(entry, keyword, text);
      if (match && (!best || compareMatches(match, best) < 0)) best = match;
    }
    if (best) matches.push(best);
  }
  return matches.sort(compareMatches);
}

type NormalizedKeyword = (typeof normalizedRules)[number]["keywords"][number];

function exactMatch(
  entry: KeywordMatch["entry"],
  keyword: NormalizedKeyword,
  text: string,
): KeywordMatch | null {
  const index = text.lastIndexOf(keyword.text);
  return index < 0
    ? null
    : { entry, length: keyword.length, end: index + keyword.text.length };
}

/** 认丢一个字时排在所有完整命中之后。 */
function fuzzyMatch(
  entry: KeywordMatch["entry"],
  keyword: NormalizedKeyword,
  text: string,
): KeywordMatch | null {
  for (const variant of keyword.variants) {
    const index = text.lastIndexOf(variant);
    if (index >= 0)
      return {
        entry,
        length: keyword.length,
        end: index + variant.length,
        fuzzy: true,
      };
  }
  return null;
}

function compareMatches(a: KeywordMatch, b: KeywordMatch) {
  return (
    Number(a.fuzzy ?? false) - Number(b.fuzzy ?? false) ||
    b.length - a.length ||
    b.end - a.end
  );
}

/** 规则对应到账本里的哪个分类：图标和名称都对上 > 只有图标（按规则顺序）> 只有名称；同档小分类优先。 */
function findRuleCategory(
  {
    rule,
    names,
    fallbackNames,
  }: { rule: ReceiptItemKeywordRule; names: string[]; fallbackNames: string[] },
  categories: readonly KeywordCategoryOption[],
) {
  let best: { id: string; score: number } | null = null;
  for (const category of categories) {
    if (category.type !== "expense" || category.systemKey) continue;
    const icon = category.iconName as KuraItemIconName | null | undefined;
    const iconIndex = icon ? rule.icons.indexOf(icon) : -1;
    const fallbackIndex = icon ? (rule.fallbackIcons ?? []).indexOf(icon) : -1;
    const categoryName = normalizeReceiptItemText(category.name);
    const nameHit = names.some((name) => categoryName.includes(name));
    const fallbackNameHit = fallbackNames.some((name) =>
      categoryName.includes(name),
    );
    if (iconIndex < 0 && !nameHit && !fallbackNameHit && fallbackIndex < 0)
      continue;
    const tier =
      iconIndex >= 0 && nameHit
        ? 0
        : iconIndex >= 0
          ? 1 + iconIndex
          : nameHit
            ? 1 + rule.icons.length
            : fallbackNameHit
              ? 2 + rule.icons.length
              : 3 + rule.icons.length + fallbackIndex;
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
