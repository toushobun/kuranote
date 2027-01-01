/** 记在普通支出里、本身就是大分类（没有小分类）的系统分类：转账手续费、税费（#1414）、优惠抵扣（#835）。 */
export const rootExpenseSystemKeys = [
  "transfer_fee",
  "consumption_tax",
  "discount",
] as const;

export type RootExpenseSystemKey = (typeof rootExpenseSystemKeys)[number];

/** 系统分类「优惠抵扣」（#835）：表单与接口里用正数，库里存负数，合计时要减去。 */
export function isDiscountSystemKey(key: string | null | undefined) {
  return key === "discount";
}

export function isRootExpenseSystemKey(
  key: string | null | undefined,
): key is RootExpenseSystemKey {
  return rootExpenseSystemKeys.some((systemKey) => systemKey === key);
}
