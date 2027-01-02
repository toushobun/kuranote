import type { AccountType } from "./accountType";

export type AccountSummary = {
  icon_url?: string | null;
  /** 卡号后四位（拍照记账按小票上的卡号选付款账户）。 */
  card_last_digits?: string[];
  currency: string;
  id: string;
  /** 停用的账户记账时不出现在账户选择里（#1597）。 */
  is_disabled?: boolean;
  name: string;
  type?: AccountType;
};
