import type { AccountHolderRole, AccountType } from "internal/account";
import type { ThemeColorKey } from "theme/themeColorTokens";
import type { ActionState } from "types/actions";

export { accountTypeOptions, accountTypes } from "internal/account";

export type { AccountHolderRole, AccountType };

export type AccountActionState = ActionState & {
  createdAccount?: import("types/transactions").TransactionAccountOption;
};

export type AccountStateAction = (
  previousState: AccountActionState,
  formData: FormData,
) => Promise<AccountActionState>;

type AccountHolderBase = {
  id: string;
  display_name: string;
  role: AccountHolderRole;
  // Supabase numeric may be returned as string to avoid precision loss.
  share_ratio: number | string | null;
};

/**
 * 持有人判别联合：kind 为 "member" 时是真实成员；"placeholder" 时是待邀请成员，
 * user_id 为 null，不能拿 placeholder_id 当作用户查询头像、邮箱或成员颜色。
 */
export type AccountHolder =
  | (AccountHolderBase & {
      kind: "member";
      user_id: string;
      placeholder_id: null;
      email: string | null;
      display_color: ThemeColorKey;
    })
  | (AccountHolderBase & {
      kind: "placeholder";
      user_id: null;
      placeholder_id: string;
      email: null;
      display_color: null;
    });

export type AccountPlaceholderHolderOption = {
  placeholder_id: string;
  display_name: string;
};

export type AccountHolderOption = {
  user_id: string;
  display_color: ThemeColorKey;
  display_name: string;
  email: string | null;
};

export type Account = {
  icon_url?: string | null;
  website_url?: string | null;
  /** 卡号后四位，拍照记账按小票上的卡号对应付款账户。 */
  card_last_digits?: string[];
  id: string;
  /** 停用的账户记账时不显示，可随时重新启用（#1597）。 */
  is_disabled?: boolean;
  name: string;
  type: AccountType;
  currency: string;
  // Supabase numeric may be returned as string to avoid precision loss.
  initial_balance: number | string;
  current_balance: number | string;
  /** 在服务端按今天参考汇率读取；null 表示缺少汇率。 */
  ledger_rate: number | string | null;
  sort_order: number;
  created_at: string;
  // 已有交易（含已作废记录、初始余额）时不能修改币种（#910）。
  has_transactions: boolean;
  holders: AccountHolder[];
};
