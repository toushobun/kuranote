import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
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
  const [noLedgerPage, { accountId }] = await Promise.all([
    loadNoLedgerPage("accountEdit"),
    params,
  ]);
  if (noLedgerPage) return noLedgerPage;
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
