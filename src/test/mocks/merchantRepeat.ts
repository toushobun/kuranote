import type {
  MerchantRepeatItem,
  MerchantRepeatPattern,
  MerchantRepeatRecord,
} from "internal/transaction";

/** 再记一笔（#1542）测试与 Storybook 用的明细。 */
export function repeatItem(
  categoryId: string,
  note: string | null = null,
  overrides: Partial<MerchantRepeatItem> = {},
): MerchantRepeatItem {
  return {
    categoryIconName: "default",
    categoryId,
    categoryName: categoryId,
    note,
    parentCategoryName: "母婴",
    ...overrides,
  };
}

export function repeatRecord(
  id: string,
  items: MerchantRepeatItem[],
  overrides: Partial<MerchantRepeatRecord> = {},
): MerchantRepeatRecord {
  return {
    amount: "1000",
    currency: "JPY",
    id,
    items,
    transactionAt: "2026-12-28T01:00:00.000Z",
    ...overrides,
  };
}

const diaperCategoryId = "00000000-0000-4000-8000-000000000101";
const formulaCategoryId = "00000000-0000-4000-8000-000000000102";
const wipesCategoryId = "00000000-0000-4000-8000-000000000103";
const applianceCategoryId = "00000000-0000-4000-8000-000000000104";

function pattern(
  index: number,
  count: number,
  amount: string,
  transactionAt: string,
  items: MerchantRepeatItem[],
): MerchantRepeatPattern {
  return {
    amount,
    count,
    currency: "JPY",
    items,
    key: `pattern-${index}`,
    latestRecordId: `00000000-0000-4000-8000-00000000020${index}`,
    latestTransactionAt: transactionAt,
  };
}

const diaper = repeatItem(diaperCategoryId, "纸尿裤", {
  categoryIconName: "diaper",
  categoryName: "婴儿用品",
});

/** Amazon 近 3 个月的订单种类（次数多的在前）。 */
export const repeatPatterns: MerchantRepeatPattern[] = [
  pattern(1, 10, "3280", "2026-12-28T01:00:00.000Z", [diaper]),
  pattern(2, 5, "2680", "2026-12-21T01:00:00.000Z", [
    repeatItem(formulaCategoryId, null, {
      categoryIconName: "baby-formula",
      categoryName: "奶粉",
    }),
  ]),
  pattern(3, 2, "4560", "2026-12-03T01:00:00.000Z", [
    diaper,
    repeatItem(wipesCategoryId, "湿巾", {
      categoryIconName: "tissue",
      categoryName: "婴儿用品",
    }),
  ]),
  pattern(4, 1, "5980", "2026-11-15T01:00:00.000Z", [
    repeatItem(applianceCategoryId, "吹风机", {
      categoryIconName: "appliance",
      categoryName: "家电",
      parentCategoryName: "生活",
    }),
  ]),
];
