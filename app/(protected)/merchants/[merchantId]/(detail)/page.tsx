import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { merchantDetailHref, merchantEditHref, routePaths } from "config/paths";
import { loadMerchantProfileView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadSpendingSummary,
  loadSpendingTransactionGroupItems,
  loadSpendingTransactionGroupPage,
  loadSpendingTransactionGroupView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { MerchantSpendingHero } from "organisms/merchants/MerchantSpendingHero/MerchantSpendingHero";
import { SpendingDetailTemplate } from "templates/statistics/SpendingDetail";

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
  const subject = { id: merchantId, kind: "merchant" } as const;
  const [profile, summary, timeGroupView] = await Promise.all([
    loadMerchantProfileView(merchantId),
    loadSpendingSummary(subject),
    loadSpendingTransactionGroupView(subject),
  ]);
  const backHref = getSafeNextPath(returnTo) ?? routePaths.merchants;

  return (
    <SpendingDetailTemplate
      backHref={backHref}
      deleteTransactionsAction={voidTransactions}
      hero={
        <MerchantSpendingHero
          editHref={
            profile.canManageMerchants
              ? merchantEditHref(
                  merchantId,
                  // 编辑页返回 / 保存后回到详情页，详情页的「返回」仍回原来的地方。
                  merchantDetailHref(
                    merchantId,
                    backHref === routePaths.merchants ? null : backHref,
                  ),
                )
              : undefined
          }
          merchant={profile.merchant}
          summary={summary}
        />
      }
      loadGroupItemsAction={loadSpendingTransactionGroupItems.bind(
        null,
        subject,
      )}
      loadMoreGroupsAction={loadSpendingTransactionGroupPage.bind(
        null,
        subject,
      )}
      loadSummaryAction={loadSpendingSummary.bind(null, subject)}
      summary={summary}
      timeGroupView={timeGroupView}
    />
  );
}
