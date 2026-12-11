import type { MerchantSearchText } from "internal/merchant";
import type { Merchant } from "types/merchants";

export function getMerchantInitial(name: string | null, fallback = "?") {
  const trimmedName = name?.trim() ?? "";

  if (trimmedName.length === 0) {
    return fallback;
  }

  return Array.from(trimmedName)[0]?.toUpperCase() ?? fallback;
}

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
