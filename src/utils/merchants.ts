import { translate } from "i18n/translate";
import type { MerchantSearchText } from "internal/merchant";
import type { Merchant } from "types/merchants";

export function normalizeSearchText(value: string) {
  return value.trim().toLowerCase();
}

export function resolveMerchantDisplayName(
  formalName: string,
  preferredAlias: string | null | undefined,
) {
  return preferredAlias ?? formalName;
}

export function getMerchantSearchTexts(
  merchant: Pick<Merchant, "name" | "note"> & {
    aliases: readonly { alias: string }[];
  },
): MerchantSearchText[] {
  const texts: MerchantSearchText[] = [
    { kind: "formal", text: merchant.name },
    ...merchant.aliases.map(
      (alias): MerchantSearchText => ({ kind: "alias", text: alias.alias }),
    ),
  ];
  if (merchant.note !== null) {
    texts.push({ kind: "note", text: merchant.note });
  }
  return texts;
}

export function findMerchantKeywordMatch(
  texts: readonly MerchantSearchText[],
  keyword: string,
  displayName?: string,
): MerchantSearchText | undefined {
  const normalizedKeyword = normalizeSearchText(keyword);
  if (!normalizedKeyword) return undefined;

  let firstMatch: MerchantSearchText | undefined;
  for (const entry of texts) {
    if (!normalizeSearchText(entry.text).includes(normalizedKeyword)) continue;
    if (displayName === undefined || entry.text === displayName) return entry;
    firstMatch ??= entry;
  }
  return firstMatch;
}

/**
 * 按关键词匹配商家；命中时返回结果，命中的不是显示名时附上说明小字（「别名：…」等）。
 * 没命中返回 undefined。
 */
export function matchMerchantKeyword(
  texts: readonly MerchantSearchText[],
  keyword: string,
  displayName: string,
): { caption?: string } | undefined {
  const match = findMerchantKeywordMatch(texts, keyword, displayName);
  if (!match) return undefined;
  return match.text === displayName
    ? {}
    : {
        caption: translate(`merchant.searchMatch.${match.kind}`, {
          text: match.text,
        }),
      };
}

export function matchesMerchantKeyword(
  texts: readonly MerchantSearchText[],
  keyword: string,
): boolean {
  return (
    normalizeSearchText(keyword).length === 0 ||
    findMerchantKeywordMatch(texts, keyword) !== undefined
  );
}

export function filterMerchantsByKeyword(
  merchants: Merchant[],
  keyword: string,
) {
  if (normalizeSearchText(keyword).length === 0) {
    return merchants;
  }

  return merchants.filter((merchant) =>
    matchesMerchantKeyword(getMerchantSearchTexts(merchant), keyword),
  );
}

/**
 * 从官网 URL 取得用于显示的域名：去掉协议、「www.」与路径。
 * 例：`https://www.skylark.co.jp/gusto/` → `skylark.co.jp`。无法解析时返回 null。
 */
export function getWebsiteDisplayDomain(websiteUrl: string | null) {
  if (!websiteUrl) return null;

  try {
    return new URL(websiteUrl).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

/**
 * 判断「写法相近」用的商家名键：忽略全角半角、大小写、空格，去掉末尾数字
 * （「西松屋」与「西松屋1」相同）。全是数字时保留数字。
 */
export function getMerchantNameSimilarityKey(name: string) {
  const compact = name.normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
  return compact.replace(/\d+$/u, "") || compact;
}

/** 两组名称（正式名、别名等）中只要有一对写法相近，就视为写法相近的商家。 */
export function hasSimilarMerchantName(
  names: readonly string[],
  otherNames: readonly string[],
) {
  const keys = new Set(names.map(getMerchantNameSimilarityKey));
  return otherNames.some((name) =>
    keys.has(getMerchantNameSimilarityKey(name)),
  );
}
