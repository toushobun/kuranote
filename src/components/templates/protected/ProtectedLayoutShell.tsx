import type { ReactNode } from "react";

import type {
  PickerColumns,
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
  merchantPickerColumns?: PickerColumns;
  categoryPickerColumns?: PickerColumns;
  updatePickerColumnsAction?: PickerColumnsAction;
};

export function ProtectedLayoutShell({
  canWriteTransactions = true,
  children,
  themeKey,
  transactionColorScheme,
  merchantPickerColumns,
  categoryPickerColumns,
  updatePickerColumnsAction,
}: ProtectedLayoutShellProps) {
  return (
    <AppShell
      canWriteTransactions={canWriteTransactions}
      themeKey={themeKey}
      transactionColorScheme={transactionColorScheme}
      merchantPickerColumns={merchantPickerColumns}
      categoryPickerColumns={categoryPickerColumns}
      updatePickerColumnsAction={updatePickerColumnsAction}
    >
      {children}
    </AppShell>
  );
}
