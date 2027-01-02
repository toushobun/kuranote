import type { ReactNode } from "react";

import { getCurrentLocale } from "i18n/translate";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { canWriteTransaction } from "internal/ledger";
import {
  defaultPickerPreferences,
  defaultTransactionColorScheme,
  defaultUserThemeKey,
} from "internal/user";
import { scheduleRecurringAutoEntries } from "internal/recurring/adapter/next/recurringAutoOnVisit";
import { updatePickerColumns } from "internal/user/adapter/next/actions";
import { LocaleCookieSync } from "organisms/settings/LocaleSettings/LocaleCookieSync";
import { TransactionSaveQueueProvider } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { ProtectedLayoutShell } from "templates/protected/ProtectedLayoutShell";
import { PageCacheScopeProvider } from "lib/pageCache/PageCacheScope";
import { buildPageCacheScope } from "lib/pageCache/pageCacheStore";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const {
    currentLedger,
    locale,
    themeKey,
    transactionColorScheme,
    pickerPreferences,
    userId,
  } = await getCurrentLedgerContext();
  if (currentLedger) scheduleRecurringAutoEntries(currentLedger.id);

  return (
    <TransactionSaveQueueProvider ledgerId={currentLedger?.id ?? null}>
      <PageCacheScopeProvider
        scope={buildPageCacheScope(userId, currentLedger?.id ?? null)}
      >
        <ProtectedLayoutShell
          canWriteTransactions={
            currentLedger
              ? canWriteTransaction(currentLedger.currentUserRole)
              : false
          }
          pickerPreferences={pickerPreferences ?? defaultPickerPreferences}
          updatePickerColumnsAction={updatePickerColumns}
          themeKey={themeKey ?? defaultUserThemeKey}
          transactionColorScheme={
            transactionColorScheme ?? defaultTransactionColorScheme
          }
        >
          {children}
          {locale && locale !== getCurrentLocale() ? (
            <LocaleCookieSync locale={locale} />
          ) : null}
        </ProtectedLayoutShell>
      </PageCacheScopeProvider>
    </TransactionSaveQueueProvider>
  );
}
