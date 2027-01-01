import { merchantPageMessages } from "config/merchantText";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  createMerchant,
  downloadMerchantAvatarImage,
  fetchMerchantIcon,
  uploadMerchantAvatarImage,
  matchMerchantPreset,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantCreateView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { MerchantCreateTemplate } from "templates/merchants/MerchantCreate";

export default async function MerchantCreatePage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = getSafeNextPath(params.returnTo);
  const noLedgerPage = await loadNoLedgerPage(
    "merchantNew",
    returnTo
      ? { back: { href: returnTo, label: merchantPageMessages.back } }
      : undefined,
  );
  if (noLedgerPage) return noLedgerPage;
  const view = await loadMerchantCreateView();

  return (
    <MerchantCreateTemplate
      createMerchantAction={createMerchant}
      avatarImageActions={{
        download: downloadMerchantAvatarImage,
        upload: uploadMerchantAvatarImage,
      }}
      fetchIconAction={fetchMerchantIcon}
      initialName={params.name?.trim() ?? ""}
      ledgerId={view.ledgerId}
      matchPresetAction={matchMerchantPreset}
      returnTo={returnTo}
      tags={view.tags}
    />
  );
}
