import type {
  MerchantMergeOption,
  MerchantMergeOptions,
} from "internal/merchant";
import type { MerchantAlias, Merchant, MerchantTag } from "types/merchants";

export function createMerchantAliasRow(
  overrides: Partial<MerchantAlias> = {},
): MerchantAlias {
  return {
    alias: "来福",
    created_at: "2026-01-01T00:00:00.000Z",
    id: "alias-1",
    is_preferred: false,
    merchant_id: "00000000-0000-4000-8000-000000001001",
    sort_order: 1,
    ...overrides,
  };
}

export function createMerchantTagRow(
  overrides: Partial<MerchantTag> = {},
): MerchantTag {
  return {
    icon: "supermarket",
    id: "00000000-0000-4000-8000-000000002001",
    merchant_count: 1,
    name: "超市",
    sort_order: 0,
    ...overrides,
  };
}

export function createMerchantRow(overrides: Partial<Merchant> = {}): Merchant {
  return {
    aliases: [],
    created_at: "2026-01-01T00:00:00.000Z",
    display_name: "LIFE超市",
    icon_url: null,
    id: "00000000-0000-4000-8000-000000001001",
    name: "LIFE超市",
    note: null,
    sort_order: 1,
    tags: [],
    website_url: "https://www.lifecorp.jp",
    ...overrides,
  };
}

export function createMerchantMergeOption(
  overrides: Partial<MerchantMergeOption> = {},
): MerchantMergeOption {
  const name = overrides.name ?? "西松屋";
  return {
    displayName: name,
    iconUrl: null,
    id: "00000000-0000-4000-8000-000000001002",
    name,
    recordCount: 38,
    searchTexts: [{ kind: "formal", text: name }],
    similar: false,
    ...overrides,
  };
}

/** 合并商家抽屉的候选：写法相近的排在前面（与服务端一致）。 */
export function createMerchantMergeOptions(): MerchantMergeOptions {
  return {
    options: [
      createMerchantMergeOption({ similar: true }),
      createMerchantMergeOption({
        id: "00000000-0000-4000-8000-000000001003",
        name: "西友",
        recordCount: 12,
      }),
      createMerchantMergeOption({
        id: "00000000-0000-4000-8000-000000001004",
        name: "セブンイレブン",
        recordCount: 54,
        searchTexts: [
          { kind: "formal", text: "セブンイレブン" },
          { kind: "alias", text: "7-Eleven" },
        ],
      }),
    ],
    presets: [
      {
        iconUrl: null,
        key: "nishimatsuya",
        name: "西松屋",
        regions: ["jp"],
        searchTexts: [
          { kind: "formal", text: "西松屋" },
          { kind: "alias", text: "Nishimatsuya" },
        ],
        similar: true,
        tagNames: ["购物订阅"],
      },
      {
        iconUrl: null,
        key: "uniqlo",
        name: "优衣库",
        regions: ["jp", "cn"],
        searchTexts: [
          { kind: "formal", text: "优衣库" },
          { kind: "alias", text: "ユニクロ" },
        ],
        similar: false,
        tagNames: ["购物订阅"],
      },
    ],
    sourceRecordCount: 12,
  };
}
