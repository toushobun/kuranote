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
  merchant: Pick<Merchant, "name" | "aliases" | "note">,
): string[] {
  return [
    merchant.name,
    ...merchant.aliases.map((alias) => alias.alias),
    ...(merchant.note === null ? [] : [merchant.note]),
  ];
}

export function matchesMerchantKeyword(
  texts: readonly string[],
  keyword: string,
): boolean {
  const normalizedKeyword = normalizeSearchText(keyword);
  return (
    normalizedKeyword.length === 0 ||
    texts.some((text) => normalizeSearchText(text).includes(normalizedKeyword))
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
    matchesMerchantKeyword(
      [merchant.display_name, ...getMerchantSearchTexts(merchant)],
      keyword,
    ),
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
