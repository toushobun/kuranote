import type { AccountType } from "./accountType";

export type AccountSummary = {
  icon_url?: string | null;
  /** 卡号后四位（拍照记账按小票上的卡号选付款账户）。 */
  card_last_digits?: string[];
  currency: string;
  id: string;
  name: string;
  type?: AccountType;
};
