export type CurrentLedgerRole = "owner" | "admin" | "member" | "viewer";

export type CurrentLedger = {
  id: string;
  name: string;
  baseCurrency: string;
  currentUserId?: string;
  currentUserRole: CurrentLedgerRole;
  transactionItemSpecialStatusEnabled?: boolean;
  multiAccountPaymentEnabled?: boolean;
};

export type LedgerWithMemberCount = CurrentLedger & {
  memberCount: number;
};

export type CurrentLedgerContext = {
  userId: string;
  email: string;
  ledgers: CurrentLedger[];
  currentLedger: CurrentLedger | null;
  themeKey?: UserThemeKey;
  transactionColorScheme?: TransactionColorScheme;
  pickerPreferences?: PickerPreferences;
  /** 账号保存的界面语言；没选过时不返回。 */
  locale?: AppLocale;
};
import type { AppLocale } from "i18n/locales";
import type {
  PickerPreferences,
  TransactionColorScheme,
  UserThemeKey,
} from "internal/user";
