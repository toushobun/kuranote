/** 记一笔的记账方式，顺序即「切换方式」抽屉里的顺序。 */
export const transactionEntryMethods = [
  { id: "merchant" },
  { id: "transfer" },
  { id: "template", disabled: true },
  { id: "photo" },
  { id: "scheduled", disabled: true },
] as const;

/** 明细类型，顺序即添加明细抽屉里的切换顺序。 */
export const transactionItemTypeIds = [
  "expense",
  "income",
  "refund",
  "reimbursement",
] as const;
