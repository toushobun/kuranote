/** 记在普通支出里、本身就是大分类（没有小分类）的系统分类：转账手续费、税费（#1414）。 */
export const rootExpenseSystemKeys = [
  "transfer_fee",
  "consumption_tax",
] as const;

export type RootExpenseSystemKey = (typeof rootExpenseSystemKeys)[number];

export function isRootExpenseSystemKey(
  key: string | null | undefined,
): key is RootExpenseSystemKey {
  return rootExpenseSystemKeys.some((systemKey) => systemKey === key);
}
