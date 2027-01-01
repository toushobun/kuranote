import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  archiveMerchant,
  downloadMerchantAvatarImage,
  fetchMerchantIcon,
  uploadMerchantAvatarImage,
  loadMerchantMergeOptions,
  mergeMerchants,
  updateMerchant,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantEditView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { MerchantEditTemplate } from "templates/merchants/MerchantEdit";

export default async function MerchantEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ merchantId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [noLedgerPage, { merchantId }, { returnTo }] = await Promise.all([
    loadNoLedgerPage("merchantEdit"),
    params,
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadMerchantEditView(merchantId);

  return (
    <MerchantEditTemplate
      archiveMerchantAction={archiveMerchant}
      avatarImageActions={{
        download: downloadMerchantAvatarImage,
        upload: uploadMerchantAvatarImage,
      }}
      fetchIconAction={fetchMerchantIcon}
      ledgerId={view.ledgerId}
      loadMergeOptionsAction={loadMerchantMergeOptions}
      merchant={view.merchant}
      mergeMerchantsAction={mergeMerchants}
      returnTo={getSafeNextPath(returnTo)}
      tags={view.tags}
      updateMerchantAction={updateMerchant}
    />
  );
}
