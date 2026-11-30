import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { fetchAccountIcon } from "internal/account/adapter/next/actions";
import {
  archiveAccount,
  updateAccount,
} from "internal/account/adapter/next/actions";
import { loadAccountEditView } from "internal/account/adapter/next/loadAccountsView";
import { AccountEditTemplate } from "templates/accounts/AccountEdit";

export default async function AccountEditPage({
  params,
}: {
  params: Promise<{ accountId: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.accountEdit}
        {...noLedger}
      />
    );
  }

  const { accountId } = await params;
  const view = await loadAccountEditView(accountId);

  return (
    <AccountEditTemplate
      fetchIconAction={fetchAccountIcon}
      {...view}
      archiveAccountAction={archiveAccount}
      updateAccountAction={updateAccount}
    />
  );
}
