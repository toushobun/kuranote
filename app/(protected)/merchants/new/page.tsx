import { merchantPageMessages } from "config/merchantText";
import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import {
  createMerchant,
  fetchMerchantIcon,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantCreateView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { MerchantCreateTemplate } from "templates/merchants/MerchantCreate";

export default async function MerchantCreatePage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; returnTo?: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    const returnTo = getSafeNextPath((await searchParams).returnTo);

    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.merchantNew}
        {...noLedger}
        back={
          returnTo
            ? { href: returnTo, label: merchantPageMessages.back }
            : noLedgerMessages.pages.merchantNew.back
        }
      />
    );
  }

  const params = await searchParams;
  const view = await loadMerchantCreateView();

  return (
    <MerchantCreateTemplate
      createMerchantAction={createMerchant}
      fetchIconAction={fetchMerchantIcon}
      initialName={params.name?.trim() ?? ""}
      ledgerId={view.ledgerId}
      returnTo={getSafeNextPath(params.returnTo)}
      tags={view.tags}
    />
  );
}
