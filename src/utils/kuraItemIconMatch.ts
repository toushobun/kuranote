import type { KuraItemIconName } from "config/kuraItemIcons";

type IconOption = {
  icon: KuraItemIconName;
  keywords: readonly string[];
  label: string;
};

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

/**
 * 导入时新建的分类 / 商家分类按名称找图标（#1223）：
 * 先找与名称完全相同的图标名称、再找关键词，然后找名称里包含的最长图标名称 / 关键词；
 * 都找不到时用 fallback。
 * 图标名称排在关键词前面，完全相同时图标名称优先（如「电费」是电费图标的名称、照明图标的关键词）。
 */
export function matchKuraItemIconByName(
  name: string,
  options: readonly IconOption[],
  fallback: KuraItemIconName,
): KuraItemIconName {
  const normalizedName = normalize(name);
  if (!normalizedName) return fallback;

  const terms = [
    ...options.map((option) => ({
      icon: option.icon,
      term: normalize(option.label),
    })),
    ...options.flatMap((option) =>
      option.keywords.map((keyword) => ({
        icon: option.icon,
        term: normalize(keyword),
      })),
    ),
  ];

  const exactMatch = terms.find(({ term }) => term === normalizedName);
  if (exactMatch) return exactMatch.icon;

  let longestMatch: (typeof terms)[number] | null = null;
  for (const current of terms) {
    if (
      normalizedName.includes(current.term) &&
      (!longestMatch || current.term.length > longestMatch.term.length)
    ) {
      longestMatch = current;
    }
  }

  return longestMatch?.icon ?? fallback;
}
