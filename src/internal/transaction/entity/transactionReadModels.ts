import type { TransactionGroupBy } from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionDateGroup,
  TransactionGroupSummaryItem,
  TransactionTimeGroupViewData,
} from "internal/transaction/service/read/transactionReadModels";

export type TransactionMonthPage = {
  groups: TransactionDateGroup[];
  nextOffset: number | null;
};

/** 明细搜索结果（#1275）：与明细列表一样按月份分组，另带命中的总条数。 */
export type TransactionSearchView = {
  groupView: TransactionTimeGroupViewData;
  totalCount: number;
};

export type TransactionGroupPage = {
  groupBy: TransactionGroupBy;
  groups: TransactionGroupSummaryItem[];
  nextOffset: number | null;
};

/** 编辑页的限制原因；有限制时显示只读详情（#928）。 */
export type TransactionEditRestriction =
  | "archivedAccount"
  | "linked"
  | "permission";

/** 导入记录的来源（Excel / 随手记）。 */
export type TransactionImportSource = "excel" | "suishouji";

/**
 * 编辑页小票底部的「记录 / 修改」（#712）。
 * 名字为 null 表示不写名字（单人账本或找不到成员）。
 */
export type TransactionRecordMeta = {
  createdAt: string;
  createdByName: string | null;
  /** 经 API 令牌（成员的 AI）记下：名字后加「AI」小标。 */
  createdViaApiToken: boolean;
  importSource: TransactionImportSource | null;
  /** 保存后没有再改过时为 null。 */
  updated: { at: string; byName: string | null; viaApiToken: boolean } | null;
};

export type TransactionRefundCandidate = {
  accountCurrency: string;
  /** 原支出首个付款账户；旧候选可以缺省。 */
  accountId?: string;
  accountName?: string;
  merchantName?: string | null;
  merchantId?: string | null;
  merchantIconUrl?: string | null;
  note?: string | null;
  reimbursementAmount?: string;
  amount: string;
  categoryIconName?: string | null;
  categoryName: string;
  id: string;
  parentCategoryName: string | null;
  refundedAmount: string;
  remainingRefundableAmount: string;
  manuallySettled?: boolean;
  /** 数据库视图的结清判定；小票预览调整后会重新计算。 */
  isSettled?: boolean;
  transactionAt: string;
  transactionRecordId: string;
};

export type TransactionLinkCandidateGroupCounts = {
  history: number;
  sameMerchant: number;
  other: number;
  partial: number;
};

export type TransactionLinkCandidatePage = {
  items: TransactionRefundCandidate[];
  nextOffset: number | null;
  /** 当前搜索与筛选条件内，数据库已结清的支出笔数。 */
  settledCount?: number;
  historyMerchantIds?: string[];
  historyMerchantNames?: string[];
  groupCounts?: TransactionLinkCandidateGroupCounts;
};
