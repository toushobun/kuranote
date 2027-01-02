import type { AccountHolder, AccountType } from "types/accounts";
import type { CategoryType } from "internal/category";
import type { MerchantEntryOptions } from "internal/merchant";
import type {
  FrequentMerchant,
  TransactionActionErrorCode,
  TransactionBatchVoidSummary,
  TransactionBusinessStatus,
  TransactionRecordStorageType,
  TransactionSpecialStatusFilterValue,
  TransactionType,
} from "internal/transaction";
import type { ThemeColorKey } from "theme/themeColorTokens";
import type { ActionState } from "types/actions";
import type { MerchantTag } from "types/merchants";
import { translate } from "i18n/translate";

/** errorCode 仅承载前端需要分支的稳定业务码；errorKey 仍是每次失败生成的随机值。 */
export type TransactionActionState = ActionState & {
  errorCode?: TransactionActionErrorCode;
};

/** 批量删除明细（#1327）的结果。 */
export type TransactionBatchVoidActionState = ActionState & {
  summary?: TransactionBatchVoidSummary;
};

export type TransactionBatchVoidAction = (
  transactionRecordIds: string[],
) => Promise<TransactionBatchVoidActionState>;

export type { TransactionBatchVoidSummary };

export type TransactionStateAction = (
  previousState: TransactionActionState,
  formData: FormData,
) => Promise<TransactionActionState>;

export const transactionTypeOptions = [
  {
    get label() {
      return translate("transactionTypes.transactionTypeOptions.expense.label");
    },
    value: "expense",
  },
  {
    get label() {
      return translate("transactionTypes.transactionTypeOptions.income.label");
    },
    value: "income",
  },
] as const;

export type { TransactionBusinessStatus };
export type {
  MerchantSpendingTotal,
  SpendingMonth,
  SpendingRanking,
  SpendingRankingEntry,
  SpendingSubject,
  SpendingSubjectKind,
  SpendingSummary,
  TransactionSearchMerchantHit,
} from "internal/transaction";
export type { TransactionRecordStorageType, TransactionType };
export type TransactionRecordType = TransactionType | "transfer";
/** 新增记账的方式（#943）：从商家记账 / 账户周转 / 标准记账。 */
export type TransactionEntryMethod = "merchant" | "transfer";
// 分类类型目前只对应支出 / 收入，用语义别名和包含 transfer 的展示类型区分。
export type TransactionCategoryType = CategoryType;

export type TransactionGroupBy =
  | "year"
  | "quarter"
  | "month"
  | "week"
  | "day"
  | "merchant"
  | "account"
  | "parentCategory"
  | "category"
  | "member"
  | "holder"
  | "specialStatus";

export type TransactionFilterRecordType =
  | "all"
  | "income"
  | "expense"
  | "refundableExpense"
  | "transfer";

export type TransactionFilters = {
  accountId?: string;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  holderId?: string;
  memberId?: string;
  merchantId?: string;
  parentCategoryId?: string;
  recordType: TransactionFilterRecordType;
  specialStatuses?: TransactionSpecialStatusFilterValue[];
};

export const defaultTransactionFilters = {
  recordType: "all",
} satisfies TransactionFilters;

export type CategorySummaryItem = {
  amount: string;
  businessNetAmount?: string;
  businessStatus?: TransactionBusinessStatus | null;
  /** 分类的图标 key（列表行分类摘要显示图标） */
  categoryIconName?: string | null;
  categoryName: string;
  categoryType?: TransactionCategoryType;
  id?: string;
  parentCategoryName: string | null;
  refundedAmount?: string;
  remainingRefundableAmount?: string;
  manuallySettled?: boolean;
  isSettled?: boolean;
};

/** 记账后台上传（#1270）：上传中 / 服务器拒绝需要处理。 */
export type TransactionUploadStatus = "uploading" | "failed";

export type TransactionRowItem = {
  attachmentCount?: number;
  attachmentLedgerId?: string;
  id: string;
  type: TransactionRecordType | "balance_adjustment";
  transaction_at: string;
  amount: string;
  originalAmount?: string;
  originalType?: TransactionCategoryType;
  transferTargetAmount?: string;
  transferFeeAmount?: string;
  transferTargetCurrency?: string;
  account_name: string;
  account_currency: string;
  account_color?: ThemeColorKey | null;
  /** 账户名前的账户类型图标；转账（两个账户）不显示。 */
  account_type?: AccountType | null;
  categoryItems: CategorySummaryItem[];
  merchant_name: string | null;
  merchant_icon_url: string | null;
  merchant_id?: string | null;
  note?: string | null;
  record_total_amount?: string;
  recorder_color?: ThemeColorKey | null;
  recorder_name?: string | null;
  show_recorder?: boolean;
  /** 还没传到服务器的保存（#1270）；已上传的记录没有这个字段。 */
  uploadStatus?: TransactionUploadStatus;
};

export type TransactionAccountOption = {
  icon_url?: string | null;
  /** 卡号后四位，拍照记账按小票上的卡号选付款账户（#1583）。 */
  card_last_digits?: string[];
  id: string;
  name: string;
  currency: string;
  /** 账户名的个性色（只有一位成员持有人时，与明细列表行相同）。 */
  color?: ThemeColorKey | null;
  /** 可直接使用已有账户的持有人摘要；旧表单调用可不传。 */
  holders?: Pick<AccountHolder, "display_color" | "display_name">[];
  /** 新增记账流程（#943）小票支付行的图标用；取不到时显示默认图标。 */
  type?: AccountType;
};

export type TransactionCategoryOption = {
  iconName?: string | null;
  /** 所属大分类的图标 key（记账选分类时显示在分组标题旁） */
  parentIconName?: string | null;
  systemKey?:
    | "special_income"
    | "refund"
    | "reimbursement"
    | "transfer_fee"
    | "system_expense"
    | "consumption_tax"
    | "discount";
  id: string;
  name: string;
  parentId: string | null;
  parentName: string | null;
  type: TransactionCategoryType;
};

export type TransactionMerchantOption = {
  id: string;
  name: string;
  icon_url: string | null;
};

export type TransactionMemberOption = {
  id: string;
  name: string;
};

export type TransactionHolderOption = {
  id: string;
  name: string;
};

export type TransactionFilterOptions = {
  accounts: TransactionAccountOption[];
  categories: TransactionCategoryOption[];
  /** 筛选选商家显示的常用商家（#1310）。 */
  frequentMerchants: FrequentMerchant[];
  holders: TransactionHolderOption[];
  members: TransactionMemberOption[];
  merchants: MerchantEntryOptions["merchants"];
  merchantTags: MerchantTag[];
  transactionItemSpecialStatusEnabled?: boolean;
};

export const emptyTransactionFilterOptions: TransactionFilterOptions = {
  accounts: [],
  categories: [],
  frequentMerchants: [],
  holders: [],
  members: [],
  merchantTags: [],
  merchants: [],
};

export type { TransactionSpecialStatusFilterValue };

export type TransactionListItem = TransactionRowItem & {
  /** 用于小计，不改变单笔原币金额显示。 */
  converted_amount: string | null;
  note: string | null;
  recorder_name: string | null;
  created_at: string;
};

export type TransactionAmountSummary = {
  missingRateCount?: number;
  income: string;
  expense: string;
  balance: string;
  currency: string;
};

export type TransactionDateGroup = {
  date: string;
  label: string;
  summary: TransactionAmountSummary;
  items: TransactionListItem[];
};

export type TransactionMonthViewData = {
  month: string;
  monthLabel: string;
  previousMonth: string;
  nextMonth: string;
  groups: TransactionDateGroup[];
  nextOffset: number | null;
};

export type TransactionMonthView = TransactionMonthViewData;

export type TransactionMonthPage = {
  groups: TransactionDateGroup[];
  nextOffset: number | null;
};

/** 明细搜索结果（#1275）：与明细列表一样按月份分组，另带命中的总条数。 */
export type TransactionSearchView = {
  groupView: TransactionTimeGroupViewData;
  totalCount: number;
};

export type TransactionSharedPaymentSummary = {
  recordCount: number;
  recordTotalAmount: string;
};

export type TransactionGroupSummaryItem = {
  id: string;
  key: string;
  label: string;
  sharedPayment?: TransactionSharedPaymentSummary;
  summary: TransactionAmountSummary;
  transactionCount: number;
};

export type TransactionGroupPage = {
  groupBy: TransactionGroupBy;
  groups: TransactionGroupSummaryItem[];
  nextOffset: number | null;
};

export type TransactionTimeGroupViewData = {
  groupBy: TransactionGroupBy;
  groups: TransactionGroupSummaryItem[];
  initialDateGroupsByGroupId: Record<string, TransactionDateGroup[]>;
  initialExpandedGroupId: string | null;
  initialNextItemOffsetByGroupId: Record<string, number | null>;
  nextOffset: number | null;
};

/** 新增转账带入的内容（如被拒绝的保存改完重新保存，#1270）。 */
export type TransferDraftValues = {
  accountId: string;
  note: string;
  transactionAt: string;
  transferAmount: string;
  transferTargetAmount?: string;
  transferFeeAmount?: string;
  transferTargetAccountId: string;
  type: "transfer";
};

export type TransferEditInitialValues = TransferDraftValues & {
  transactionRecordId: string;
};

export type {
  TransactionRefundCandidate,
  TransactionLinkCandidatePage,
  TransactionLinkCandidatePageInput,
} from "internal/transaction";
