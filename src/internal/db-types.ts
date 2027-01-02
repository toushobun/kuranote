import type { ThemeColorKey } from "theme/themeColorTokens";
import type { AccountType } from "internal/account";
import type { CategoryType } from "internal/category";
import type { TransactionRecordStorageType } from "internal/transaction";
import type { TransactionSpecialStatusStorageValue } from "internal/transaction";

export type TransactionRecordDbRow = {
  attachment_count?: number;
  /** 当前账本币种换算率；null 表示汇率缺失，不能视为 1:1。 */
  ledger_rate: number | string | null;
  record_currency: string | null;
  id: string;
  type: TransactionRecordStorageType;
  transaction_at: string;
  merchant_id: string | null;
  note: string | null;
  created_by?: string | null;
  created_at: string;
  created_via_api_token?: boolean;
  updated_by?: string | null;
  updated_at?: string;
  updated_via_api_token?: boolean;
};

// 从本地 Supabase 生成的 transaction_payment 行类型。金额字段与 TransactionItemDbRow 一样用 string。
export type TransactionPaymentDbRow = {
  account_id: string;
  amount: string;
  balance_delta: string;
  sort_order: number;
  transaction_record_id: string;
};

export type TransactionItemDbRow = {
  id?: string;
  transaction_record_id: string;
  // 普通记录为 NULL（账户来自 transaction_payment，#914）；转账 / 余额调整仍保存账户。
  account_id: string | null;
  category_id: string | null;
  amount: string;
  business_net_amount?: string;
  // 普通记录为 NULL（余额来自 transaction_payment，#911）。
  balance_delta?: string | null;
  note?: string | null;
  special_status?: TransactionSpecialStatusStorageValue | null;
  manually_settled?: boolean | null;
  remaining_offset_amount?: string | null;
  is_settled?: boolean | null;
  refunded_amount?: string;
  reimbursement_amount?: string;
  has_refund_link?: boolean;
  has_reimbursement_link?: boolean;
  is_refund_income?: boolean;
  is_reimbursement_income?: boolean;
  updated_at?: string;
};

export type AccountOptionDbRow = {
  icon_url?: string | null;
  id: string;
  name: string;
  currency: string;
  /** 列表行在账户名前显示账户类型图标。 */
  type?: AccountType;
};

export type CategorySummaryDbRow = {
  /** 只有交易表单的分类候选会带上图标。 */
  icon_name?: string | null;
  system_key?:
    | "special_income"
    | "refund"
    | "reimbursement"
    | "transfer_fee"
    | "system_expense"
    | "consumption_tax"
    | "discount"
    | null;
  id: string;
  name: string;
  parent_id: string | null;
  type: CategoryType;
};

export type CategoryOptionDbRow = CategorySummaryDbRow;

export type LedgerMemberDisplaySettingDbRow = {
  display_color?: string | null;
  display_name: string | null;
  user_id: string;
};

export type MerchantSummaryDbRow = {
  id: string;
  name: string;
  icon_url: string | null;
};

export type AppUserSummaryDbRow = {
  display_color?: ThemeColorKey | null;
  id: string;
  display_name: string;
};

// 从本地 Supabase 生成的 ledger_placeholder_member 行类型。
export type LedgerPlaceholderMemberDbRow = {
  claimed_at: string | null;
  claimed_by: string | null;
  created_at: string;
  created_by: string;
  display_name: string;
  id: string;
  ledger_id: string;
};

// 从本地 Supabase 生成的 account_holder 行类型。
export type AccountHolderDbRow = {
  account_id: string;
  created_at: string;
  created_by: string | null;
  id: string;
  ledger_id: string;
  placeholder_id: string | null;
  role: string;
  share_ratio: number | null;
  updated_at: string;
  updated_by: string | null;
  user_id: string | null;
};

// 从本地 Supabase 生成的 account_name_scope 行类型。
export type AccountNameScopeDbRow = {
  account_id: string;
  currency: string;
  holder_placeholder_id: string | null;
  holder_user_id: string | null;
  ledger_id: string;
  name: string;
  type: string;
};

// 从本地 Supabase 生成的 ledger_invite 行类型。
export type LedgerInviteDbRow = {
  accepted_at: string | null;
  accepted_by: string | null;
  created_at: string;
  created_by: string;
  id: string;
  invite_token: string | null;
  inviter_user_id: string;
  ledger_id: string;
  placeholder_id: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  role: string;
  token_hash: string;
};

export type AccountWebsiteDbFields = {
  website_url: string | null;
  icon_url: string | null;
};
