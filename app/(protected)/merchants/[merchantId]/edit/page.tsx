import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import {
  archiveMerchant,
  fetchMerchantIcon,
  updateMerchant,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantEditView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { MerchantEditTemplate } from "templates/merchants/MerchantEdit";

export default async function MerchantEditPage({
  params,
}: {
  params: Promise<{ merchantId: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.merchantEdit}
        {...noLedger}
      />
    );
  }

  const { merchantId } = await params;
  const view = await loadMerchantEditView(merchantId);

  return (
    <MerchantEditTemplate
      archiveMerchantAction={archiveMerchant}
      fetchIconAction={fetchMerchantIcon}
      ledgerId={view.ledgerId}
      merchant={view.merchant}
      tags={view.tags}
      updateMerchantAction={updateMerchant}
    />
  );
}
