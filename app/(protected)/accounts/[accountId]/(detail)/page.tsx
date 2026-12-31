import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { accountDetailHref, accountEditHref, routePaths } from "config/paths";
import { loadAccountDetailView } from "internal/account/adapter/next/loadAccountsView";
import { loadCategoriesView } from "internal/category/adapter/next/loadCategoryViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadSpendingSummary,
  loadSpendingTransactionGroupItems,
  loadSpendingTransactionGroupPage,
  loadSpendingTransactionGroupView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { AccountSpendingHero } from "organisms/accounts/AccountSpendingHero/AccountSpendingHero";
import { SpendingDetailTemplate } from "templates/statistics/SpendingDetail";
import { loadSpendingRankingCard } from "templates/statistics/loadSpendingRankingCard";

export default async function AccountDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [noLedgerPage, { accountId }, { returnTo }] = await Promise.all([
    loadNoLedgerPage("accountDetail"),
    params,
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const subject = { id: accountId, kind: "account" } as const;
  const [{ account, canManageAccounts }, summary, timeGroupView, categories] =
    await Promise.all([
      loadAccountDetailView(accountId),
      loadSpendingSummary(subject),
      loadSpendingTransactionGroupView(subject),
      loadCategoriesView(),
    ]);
  const backHref = getSafeNextPath(returnTo) ?? routePaths.accounts;
  // 编辑页返回 / 保存后回到详情页，详情页的「返回」仍回原来的地方。
  const currentHref = accountDetailHref(
    accountId,
    backHref === routePaths.accounts ? null : backHref,
  );
  const ranking = await loadSpendingRankingCard({
    categories: categories.categories,
    returnTo: currentHref,
    subject,
    summary,
    withParentName: true,
  });

  return (
    <SpendingDetailTemplate
      backHref={backHref}
      deleteTransactionsAction={voidTransactions}
      hero={
        <AccountSpendingHero
          account={account}
          editHref={
            canManageAccounts
              ? accountEditHref(accountId, currentHref)
              : undefined
          }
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
      ranking={ranking}
      summary={summary}
      timeGroupView={timeGroupView}
    />
  );
}
