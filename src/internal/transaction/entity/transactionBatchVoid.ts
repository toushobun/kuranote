/** 批量删除的结果：删了几笔，没删的按原因计数。 */
export type TransactionBatchVoidSummary = {
  deletedCount: number;
  /** 这次删掉的与之前已经被删除的记录 id：列表可以马上拿掉这些行。 */
  removedIds: string[];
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
