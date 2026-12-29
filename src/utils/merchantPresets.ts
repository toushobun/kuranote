import type { LedgerSetupRegion, LedgerSetupTemplate } from "internal/ledger";
import { normalizeSearchText } from "utils/merchants";
import { buildStoredWebsiteIconUrl } from "utils/websiteIcons";

/** 向导与商家管理共用模板到勾选列表的转换，不复制模板数据。 */
export function buildMerchantChecklist(template: LedgerSetupTemplate) {
  return {
    groups: [...template.merchantTags]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((tag) => ({
        icon: tag.icon,
        itemKeys: template.merchants
          .filter(({ tagKeys }) => tagKeys.includes(tag.key))
          .map(({ key }) => key),
        key: tag.key,
        name: tag.name,
      })),
    items: template.merchants.map(
      ({ key, name, websiteUrl, aliases, regions }) => ({
        key,
        name,
        secondaryText:
          aliases.map(({ alias }) => alias).join(" · ") || undefined,
        iconUrl: buildStoredWebsiteIconUrl(websiteUrl),
        regions,
      }),
    ),
  };
}

export function getAddedMerchantPresetKeys(
  template: LedgerSetupTemplate,
  existingNames: readonly string[],
  existingDisplayNames: readonly string[] = [],
) {
  const names = new Set(existingNames.map(normalizeSearchText));
  const displayNames = new Set(existingDisplayNames.map(normalizeSearchText));
  const matchNames = getMerchantPresetMatchNames(template);
  return template.merchants
    .filter(
      ({ key, name }) =>
        displayNames.has(normalizeSearchText(name)) ||
        (matchNames.get(key) ?? []).some((value) =>
          names.has(normalizeSearchText(value)),
        ),
    )
    .map(({ key }) => key);
}

/**
 * 歧义别名继续用于搜索；判重只使用整个目录中唯一指向一家商家的名称。
 * 中日拆成两条的同一品牌（brandKey 相同）共用的名称不算歧义。
 */
export function getMerchantPresetMatchNames(template: LedgerSetupTemplate) {
  const owners = new Map<string, Set<string>>();
  for (const { brandKey, key, name, aliases } of template.merchants) {
    for (const value of [name, ...aliases.map((a) => a.alias)]) {
      const normalized = normalizeSearchText(value);
      const brands = owners.get(normalized) ?? new Set<string>();
      brands.add(brandKey ?? key);
      owners.set(normalized, brands);
    }
  }
  return new Map(
    template.merchants.map(({ key, name, aliases }) => [
      key,
      [name, ...aliases.map((a) => a.alias)].filter(
        (value) => owners.get(normalizeSearchText(value))?.size === 1,
      ),
    ]),
  );
}

/**
 * 名称（不区分大小写、忽略前后空白）唯一对上的预设商家 key。
 * 同一个名称属于多家时不猜；中日拆成两条的同一品牌都对上时，优先账本所在地区的那条。
 */
export function findMerchantPresetKeyByName(
  template: LedgerSetupTemplate,
  region: LedgerSetupRegion | null,
  name: string,
) {
  const normalized = normalizeSearchText(name);
  if (!normalized) return null;
  const keys = [...getMerchantPresetMatchNames(template)]
    .filter(([, names]) =>
      names.some((value) => normalizeSearchText(value) === normalized),
    )
    .map(([key]) => key);
  return (
    keys.find((key) =>
      template.merchants
        .find((merchant) => merchant.key === key)
        ?.regions.includes(region ?? "jp"),
    ) ??
    keys[0] ??
    null
  );
}
