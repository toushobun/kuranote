import { accountFormMessages } from "config/accountMessages";
import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { fetchAccountIcon } from "internal/account/adapter/next/actions";
import { createAccount } from "internal/account/adapter/next/actions";
import { loadAccountCreateView } from "internal/account/adapter/next/loadAccountsView";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { AccountCreateTemplate } from "templates/accounts/AccountCreate";

export default async function AccountCreatePage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    const returnTo = getSafeNextPath((await searchParams).returnTo);

    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.accountNew}
        {...noLedger}
        back={
          returnTo
            ? { href: returnTo, label: accountFormMessages.back }
            : noLedgerMessages.pages.accountNew.back
        }
      />
    );
  }

  const params = await searchParams;
  const view = await loadAccountCreateView();

  return (
    <AccountCreateTemplate
      fetchIconAction={fetchAccountIcon}
      {...view}
      createAccountAction={createAccount}
      returnTo={getSafeNextPath(params.returnTo)}
    />
  );
}
