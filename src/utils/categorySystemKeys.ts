import { translatedMessages } from "i18n/translatedMessages";

/**
 * 大分类「系统分类」下的系统小分类：转账手续费、税费（#1414）、优惠抵扣（#835）。
 * 记账时放在明细最下面的虚线下方。
 */
export const expenseSystemItemKeys = [
  "transfer_fee",
  "consumption_tax",
  "discount",
] as const;

export type ExpenseSystemItemKey = (typeof expenseSystemItemKeys)[number];

/** 系统分类「优惠抵扣」（#835）：表单与接口里用正数，库里存负数，合计时要减去。 */
export function isDiscountSystemKey(key: string | null | undefined) {
  return key === "discount";
}

export function isExpenseSystemItemKey(
  key: string | null | undefined,
): key is ExpenseSystemItemKey {
  return expenseSystemItemKeys.some((systemKey) => systemKey === key);
}

/** 系统分类的名称（#1148）：库里存简体中文，显示时按 system_key 换成当前语言。 */
const systemCategoryNames = translatedMessages({
  consumption_tax: "category.systemNames.consumption_tax",
  discount: "category.systemNames.discount",
  refund: "category.systemNames.refund",
  reimbursement: "category.systemNames.reimbursement",
  special_income: "category.systemNames.special_income",
  system_expense: "category.systemNames.system_expense",
  transfer_fee: "category.systemNames.transfer_fee",
});

type SystemCategoryKey = keyof typeof systemCategoryNames;

function isSystemCategoryKey(key: string): key is SystemCategoryKey {
  return Object.hasOwn(systemCategoryNames, key);
}

/** 系统分类按当前语言显示；用户自己的分类原样显示（改过的名字不翻译）。 */
export function getCategoryDisplayName(category: {
  name: string;
  system_key?: string | null;
}): string {
  const key = category.system_key;
  return key && isSystemCategoryKey(key)
    ? systemCategoryNames[key]
    : category.name;
}
