import type { BalanceAdjustmentEditInitialValues } from "internal/transaction/entity/balanceAdjustment";
import type { AccountType } from "internal/account";
import type { CategoryType } from "internal/category";
import type { MerchantEntryOptions, MerchantSummary } from "internal/merchant";
import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import type { TransactionGroupBy } from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionEditRestriction,
  TransactionRecordMeta,
} from "internal/transaction/entity/transactionReadModels";
import type { TransactionType } from "internal/transaction/entity/transactionType";
import type {
  TransactionBusinessStatus,
  TransactionSpecialStatus,
} from "internal/transaction/entity/transactionSpecialStatus";
import type { ThemeColorKey } from "theme/themeColorTokens";

export type TransactionCategorySummaryItem = {
  amount: string;
  businessNetAmount?: string;
  businessStatus?: TransactionBusinessStatus | null;
  categoryIconName?: string | null;
  categoryName: string;
  categoryType?: CategoryType;
  id?: string;
  parentCategoryName: string | null;
  note?: string | null;
  refundedAmount?: string;
  remainingRefundableAmount?: string;
  manuallySettled?: boolean;
  isSettled?: boolean;
};

export type TransactionListItem = {
  attachmentCount?: number;
  attachmentLedgerId?: string;
  account_color?: ThemeColorKey | null;
  account_currency: string;
  account_id?: string;
  account_name: string;
  account_type?: AccountType | null;
  amount: string;
  /** 单笔展示仍为原币；本字段仅供日期/月度合计使用。 */
  converted_amount: string | null;
  originalAmount?: string;
  originalType?: CategoryType;
  transferTargetAmount?: string;
  transferFeeAmount?: string;
  transferTargetCurrency?: string;
  categoryItems: TransactionCategorySummaryItem[];
  created_at: string;
  id: string;
  merchant_icon_url: string | null;
  merchant_id?: string | null;
  merchant_name: string | null;
  note: string | null;
  /** 真实记录备注，不受列表级首明细备注回退影响。 */
  record_note?: string | null;
  /** 有账户筛选 ∧ 多账户记录时：整笔金额（付款明细 amount 合计），用于「共同支付」行。 */
  record_total_amount?: string;
  recorder_color?: ThemeColorKey | null;
  recorder_name: string | null;
  show_recorder?: boolean;
  transaction_at: string;
  type: TransactionType | "transfer" | "balance_adjustment";
};

export type TransactionAccountOption = {
  icon_url?: string | null;
  /** 卡号后四位，拍照记账按小票上的卡号选付款账户（#1583）。 */
  card_last_digits?: string[];
  /** 停用的账户记账时不出现在账户选择里（#1597）。 */
  is_disabled?: boolean;
  currency: string;
  /** 新增记账流程（#943）带账户名个性色（只有一位成员持有人时）；其他表单不读取。 */
  color?: ThemeColorKey | null;
  /** 新增记账流程（#943）带持有人与其个性色（占位持有人为 null）；其他表单不读取。 */
  holders?: { display_color: ThemeColorKey | null; display_name: string }[];
  id: string;
  name: string;
  /** 新增记账流程（#943）带账户类型；其他表单不读取。 */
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
  type: CategoryType;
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
  /** 筛选抽屉复用记账的账户列表（#1310），带持有人与账户类型。 */
  accounts: TransactionEntryOptions["accountOptions"];
  categories: TransactionCategoryOption[];
  /** 账户持有人（含占位成员），末尾为「未指定持有人」。 */
  holders: TransactionHolderOption[];
  members: TransactionMemberOption[];
  /** 筛选抽屉复用记账的选商家画面（#1310），带商家分类与搜索文字。 */
  merchants: MerchantEntryOptions["merchants"];
  merchantTags: MerchantEntryOptions["tags"];
  transactionItemSpecialStatusEnabled?: boolean;
};

export type TransactionFormOptions = {
  accountOptions: TransactionAccountOption[];
  categoryOptions: TransactionCategoryOption[];
  merchantOptions: MerchantSummary[];
  multiAccountPaymentEnabled: boolean;
  transactionItemSpecialStatusEnabled: boolean;
};

export type TransactionAmountSummary = {
  missingRateCount?: number;
  balance: string;
  currency: string;
  expense: string;
  income: string;
};

export type TransactionDateGroup = {
  date: string;
  items: TransactionListItem[];
  label: string;
  summary: TransactionAmountSummary;
};

/** 组头「含共同支付 N 笔 · 整笔 Y」的数据，只在组合计含命中明细全额时给出。 */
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

export type TransactionTimeGroupViewData = {
  groupBy: TransactionGroupBy;
  groups: TransactionGroupSummaryItem[];
  initialDateGroupsByGroupId: Record<string, TransactionDateGroup[]>;
  initialExpandedGroupId: string | null;
  initialNextItemOffsetByGroupId: Record<string, number | null>;
  nextOffset: number | null;
};

export type TransferEditInitialValues = {
  accountId: string;
  note: string;
  transactionAt: string;
  transactionRecordId: string;
  transferAmount: string;
  transferTargetAmount?: string;
  transferFeeAmount?: string;
  transferTargetAccountId: string;
  type: "transfer";
};

type TransactionIncomeLinkCandidate = {
  accountCurrency: string;
  accountId: string;
  amount: string;
  categoryIconName?: string | null;
  categoryName: string;
  id: string;
  parentCategoryName: string | null;
  note?: string | null;
  refundedAmount: string;
  remainingRefundableAmount: string;
  reimbursementAmount?: string;
  manuallySettled?: boolean;
  isSettled?: boolean;
  transactionAt: string;
  transactionRecordId: string;
};

/** 新增记账页（#943）：账户必带持有人、商家带商家分类。 */
export type TransactionEntryOptions = Omit<
  TransactionFormOptions,
  "accountOptions" | "merchantOptions"
> & {
  accountOptions: (TransactionAccountOption & {
    holders: { display_name: string }[];
    type: AccountType;
  })[];
  merchantOptions: MerchantEntryOptions["merchants"];
  merchantTags: MerchantEntryOptions["tags"];
};

export type NewTransactionView = TransactionEntryOptions & {
  canWriteTransactions: boolean;
  /** 停用的账户（不在 accountOptions 里）：定期记账等已用到它们时显示名称（#1597）。 */
  disabledAccountOptions: TransactionAccountOption[];
  /** 浏览器端读取常用商家与商家建议时使用（#948）。 */
  ledgerId: string;
  ledgerName: string;
};

/** 编辑记录的读取模型；选项默认是旧表单用的 `TransactionFormOptions`。 */
export type EditTransactionView<
  Options extends EditTransactionViewOptions = TransactionFormOptions,
> = Options & {
  /**
   * 记录引用的账户中已归档、不在 accountOptions 里的账户（普通记录的付款账户、转账的转出 / 转入账户）。
   * 有归档账户时编辑页只读，用它显示账户名称与记录实际币种（#962、#966）。
   */
  archivedAccountOptions?: TransactionAccountOption[];
  canDelete: boolean;
  editRestriction: TransactionEditRestriction | null;
  /** 小票底部的「记录 / 修改」（#712）。 */
  recordMeta: TransactionRecordMeta;
  initialValues:
    | BalanceAdjustmentEditInitialValues
    | TransferEditInitialValues
    | {
        // 记录级乐观锁版本（transaction_record.updated_at），表单原样回传。
        expectedRecordUpdatedAt?: string;
        payments: TransactionPayment[];
        items: {
          amount: string;
          businessNetAmount?: string;
          savedLinkAllocation?: {
            actualTargetAmount: string;
            foldedBackAmount: string;
            convertedAmount: string;
            incomeCurrency: string;
            targetCurrency: string;
            rate: number;
            rateDate: string;
          };
          crossCurrencyOffsets?: {
            kind: "refund" | "reimbursement";
            incomeAmount: string;
            incomeCurrency: string;
            convertedAmount: string;
            targetCurrency: string;
          }[];
          businessStatus?: TransactionBusinessStatus | null;
          categoryId: string;
          expectedUpdatedAt?: string;
          id?: string;
          refundCandidate?: TransactionIncomeLinkCandidate | null;
          reimbursementCandidate?: TransactionIncomeLinkCandidate | null;
          refundedAmount?: string;
          reimbursementAmount?: string;
          manuallySettled?: boolean;
          note?: string;
          specialStatus: TransactionSpecialStatus | null;
        }[];
        merchantId: string;
        note: string;
        transactionAt: string;
        transactionRecordId: string;
        type: TransactionType;
      };
  ledgerName: string;
};

type EditTransactionViewOptions = Pick<
  TransactionFormOptions,
  "accountOptions" | "categoryOptions"
>;

/** 编辑记账页（#962）：选项与新增记账一致（账户带持有人、商家带商家分类），另附账本 ID 供浏览器端读取商家建议。 */
export type EditTransactionEntryView =
  EditTransactionView<TransactionEntryOptions> & {
    /** 已保存的小票照片张数；为 0 时编辑页不读取照片。 */
    attachmentCount: number;
    canWriteTransactions: boolean;
    ledgerId: string;
  };
