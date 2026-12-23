/** 批量删除明细（#1327）一次最多删除的笔数，与数据库 void_transactions 的上限一致。 */
export const transactionBatchVoidLimit = 500;

/** 批量删除的结果：删了几笔，没删的按原因计数。 */
export type TransactionBatchVoidSummary = {
  deletedCount: number;
  skipped: {
    /** 账户已归档的余额调整。 */
    accountArchived: number;
    /** 成员只能删除自己记的记录。 */
    forbidden: number;
    /** 有退款 / 报销关联的原支出。 */
    linked: number;
    /** 已经被删除或不存在。 */
    notFound: number;
  };
};

/** 数据库逐笔返回的结果。 */
export type TransactionBatchVoidOutcome =
  | "account_archived"
  | "deleted"
  | "linked"
  | "not_found";
