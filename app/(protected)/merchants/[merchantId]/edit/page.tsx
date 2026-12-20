import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  archiveMerchant,
  fetchMerchantIcon,
  loadMerchantMergeOptions,
  mergeMerchants,
  updateMerchant,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantEditView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { MerchantEditTemplate } from "templates/merchants/MerchantEdit";

export default async function MerchantEditPage({
  params,
}: {
  params: Promise<{ merchantId: string }>;
}) {
  const [noLedgerPage, { merchantId }] = await Promise.all([
    loadNoLedgerPage("merchantEdit"),
    params,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadMerchantEditView(merchantId);

  return (
    <MerchantEditTemplate
      archiveMerchantAction={archiveMerchant}
      fetchIconAction={fetchMerchantIcon}
      ledgerId={view.ledgerId}
      loadMergeOptionsAction={loadMerchantMergeOptions}
      merchant={view.merchant}
      mergeMerchantsAction={mergeMerchants}
      tags={view.tags}
      updateMerchantAction={updateMerchant}
    />
  );
}
