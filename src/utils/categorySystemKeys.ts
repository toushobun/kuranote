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
