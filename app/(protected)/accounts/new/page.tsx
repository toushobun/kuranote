import { accountFormMessages } from "config/accountMessages";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  downloadAccountAvatarImage,
  fetchAccountIcon,
  uploadAccountAvatarImage,
} from "internal/account/adapter/next/actions";
import { createAccount } from "internal/account/adapter/next/actions";
import { loadAccountCreateView } from "internal/account/adapter/next/loadAccountsView";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { AccountCreateTemplate } from "templates/accounts/AccountCreate";

export default async function AccountCreatePage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = getSafeNextPath(params.returnTo);
  const noLedgerPage = await loadNoLedgerPage(
    "accountNew",
    returnTo
      ? { back: { href: returnTo, label: accountFormMessages.back } }
      : undefined,
  );
  if (noLedgerPage) return noLedgerPage;
  const view = await loadAccountCreateView();

  return (
    <AccountCreateTemplate
      avatarImageActions={{
        download: downloadAccountAvatarImage,
        upload: uploadAccountAvatarImage,
      }}
      fetchIconAction={fetchAccountIcon}
      {...view}
      createAccountAction={createAccount}
      returnTo={returnTo}
    />
  );
}
