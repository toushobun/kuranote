import type { AccountType } from "./accountType";

export type AccountSummary = {
  icon_url?: string | null;
  currency: string;
  id: string;
  name: string;
  type?: AccountType;
};
