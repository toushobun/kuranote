import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { routePaths } from "config/paths";
import { loadMerchantProfileView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadMerchantSpendingSummary,
  loadMerchantTransactionGroupItems,
  loadMerchantTransactionGroupPage,
  loadMerchantTransactionGroupView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { MerchantDetailTemplate } from "templates/merchants/MerchantDetail";

export default async function MerchantDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ merchantId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [noLedgerPage, { merchantId }, { returnTo }] = await Promise.all([
    loadNoLedgerPage("merchantDetail"),
    params,
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const [profile, summary, timeGroupView] = await Promise.all([
    loadMerchantProfileView(merchantId),
    loadMerchantSpendingSummary(merchantId),
    loadMerchantTransactionGroupView(merchantId),
  ]);

  return (
    <MerchantDetailTemplate
      backHref={getSafeNextPath(returnTo) ?? routePaths.merchants}
      canManageMerchants={profile.canManageMerchants}
      deleteTransactionsAction={voidTransactions}
      loadGroupItemsAction={loadMerchantTransactionGroupItems.bind(
        null,
        merchantId,
      )}
      loadMoreGroupsAction={loadMerchantTransactionGroupPage.bind(
        null,
        merchantId,
      )}
      loadSummaryAction={loadMerchantSpendingSummary.bind(null, merchantId)}
      merchant={profile.merchant}
      summary={summary}
      timeGroupView={timeGroupView}
    />
  );
}
