import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { merchantResultValues } from "config/paths";
import {
  addMerchantPresets,
  loadMerchantPresets,
  archiveMerchantTag,
  createMerchantTag,
  reorderMerchantTags,
  reorderMerchants,
  setPreferredMerchantAlias,
  updateMerchantTag,
} from "internal/merchant/adapter/next/actions";
import { loadMerchantsView } from "internal/merchant/adapter/next/loadMerchantsView";
import { MerchantsTemplate } from "templates/merchants/Merchants";

export default async function MerchantsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    tagId?: string;
    result?: string;
    count?: string;
  }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.merchants}
        {...noLedger}
      />
    );
  }

  const params = await searchParams;
  const view = await loadMerchantsView({
    keyword: params.q,
    tagId: params.tagId,
  });

  return (
    <MerchantsTemplate
      addPresetsAction={addMerchantPresets}
      loadPresetsAction={loadMerchantPresets}
      presetAddedCount={
        Number.isSafeInteger(Number(params.count)) && Number(params.count) >= 0
          ? Number(params.count)
          : 0
      }
      archiveAction={archiveMerchantTag}
      canManageMerchants={view.canManageMerchants}
      createAction={createMerchantTag}
      keyword={params.q ?? ""}
      ledgerId={view.ledgerId}
      merchants={view.merchants}
      setPreferredMerchantAliasAction={setPreferredMerchantAlias}
      saveResult={
        params.result === merchantResultValues.presetsAdded ||
        params.result === merchantResultValues.created ||
        params.result === merchantResultValues.updated ||
        params.result === merchantResultValues.archived
          ? params.result
          : null
      }
      selectedTag={view.selectedTag}
      reorderAction={reorderMerchantTags}
      reorderMerchantsAction={reorderMerchants}
      tagFilterError={view.tagFilterError}
      tags={view.tags}
      updateAction={updateMerchantTag}
    />
  );
}
