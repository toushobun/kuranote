import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  downloadAccountAvatarImage,
  fetchAccountIcon,
  uploadAccountAvatarImage,
} from "internal/account/adapter/next/actions";
import {
  archiveAccount,
  updateAccount,
} from "internal/account/adapter/next/actions";
import { loadAccountEditView } from "internal/account/adapter/next/loadAccountsView";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { AccountEditTemplate } from "templates/accounts/AccountEdit";

export default async function AccountEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [noLedgerPage, { accountId }, { returnTo }] = await Promise.all([
    loadNoLedgerPage("accountEdit"),
    params,
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadAccountEditView(accountId);

  return (
    <AccountEditTemplate
      avatarImageActions={{
        download: downloadAccountAvatarImage,
        upload: uploadAccountAvatarImage,
      }}
      fetchIconAction={fetchAccountIcon}
      {...view}
      archiveAccountAction={archiveAccount}
      returnTo={getSafeNextPath(returnTo)}
      updateAccountAction={updateAccount}
    />
  );
}
