import type { ReactNode } from "react";

import type {
  PickerPreferences,
  TransactionColorScheme,
  UserThemeKey,
} from "internal/user";
import type { PickerColumnsAction } from "types/user";
import { AppShell } from "templates/protected/AppShell";

type ProtectedLayoutShellProps = {
  canWriteTransactions?: boolean;
  children: ReactNode;
  themeKey: UserThemeKey;
  transactionColorScheme: TransactionColorScheme;
  pickerPreferences?: PickerPreferences;
  updatePickerColumnsAction?: PickerColumnsAction;
};

export function ProtectedLayoutShell({
  canWriteTransactions = true,
  children,
  themeKey,
  transactionColorScheme,
  pickerPreferences,
  updatePickerColumnsAction,
}: ProtectedLayoutShellProps) {
  return (
    <AppShell
      canWriteTransactions={canWriteTransactions}
      themeKey={themeKey}
      transactionColorScheme={transactionColorScheme}
      pickerPreferences={pickerPreferences}
      updatePickerColumnsAction={updatePickerColumnsAction}
    >
      {children}
    </AppShell>
  );
}
