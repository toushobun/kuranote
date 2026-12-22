import type { ReactNode } from "react";

import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { canWriteTransaction } from "internal/ledger";
import {
  defaultPickerColumns,
  defaultTransactionColorScheme,
  defaultUserThemeKey,
} from "internal/user";
import { updatePickerColumns } from "internal/user/adapter/next/actions";
import { TransactionSaveQueueProvider } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { ProtectedLayoutShell } from "templates/protected/ProtectedLayoutShell";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const {
    currentLedger,
    themeKey,
    transactionColorScheme,
    merchantPickerColumns,
    categoryPickerColumns,
  } = await getCurrentLedgerContext();

  return (
    <TransactionSaveQueueProvider ledgerId={currentLedger?.id ?? null}>
      <ProtectedLayoutShell
        canWriteTransactions={
          currentLedger
            ? canWriteTransaction(currentLedger.currentUserRole)
            : false
        }
        merchantPickerColumns={merchantPickerColumns ?? defaultPickerColumns}
        categoryPickerColumns={categoryPickerColumns ?? defaultPickerColumns}
        updatePickerColumnsAction={updatePickerColumns}
        themeKey={themeKey ?? defaultUserThemeKey}
        transactionColorScheme={
          transactionColorScheme ?? defaultTransactionColorScheme
        }
      >
        {children}
      </ProtectedLayoutShell>
    </TransactionSaveQueueProvider>
  );
}
