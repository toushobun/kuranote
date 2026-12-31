import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { categoryDetailHref, categoryEditHref, routePaths } from "config/paths";
import { loadCategoryDetailView } from "internal/category/adapter/next/loadCategoryViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadSpendingSummary,
  loadSpendingTransactionGroupItems,
  loadSpendingTransactionGroupPage,
  loadSpendingTransactionGroupView,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { CategorySpendingHero } from "organisms/categories/CategorySpendingHero/CategorySpendingHero";
import { SpendingDetailTemplate } from "templates/statistics/SpendingDetail";
import { loadSpendingRankingCard } from "templates/statistics/loadSpendingRankingCard";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ categoryId: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [noLedgerPage, { categoryId }, { returnTo }] = await Promise.all([
    loadNoLedgerPage("categoryDetail"),
    params,
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadCategoryDetailView(categoryId);
  const { category, parent } = view;
  const isParent = parent === null;
  const subject = {
    id: categoryId,
    kind: isParent ? "parentCategory" : "category",
  } as const;
  const [summary, timeGroupView] = await Promise.all([
    loadSpendingSummary(subject),
    loadSpendingTransactionGroupView(subject),
  ]);
  const backHref = getSafeNextPath(returnTo) ?? routePaths.categories;
  const currentHref = categoryDetailHref(
    categoryId,
    backHref === routePaths.categories ? null : backHref,
  );
  const ranking = isParent
    ? await loadSpendingRankingCard({
        categories: [category],
        returnTo: currentHref,
        subject,
        summary,
        withParentName: false,
      })
    : null;

  return (
    <SpendingDetailTemplate
      backHref={backHref}
      deleteTransactionsAction={voidTransactions}
      hero={
        <CategorySpendingHero
          category={category}
          editHref={
            view.canManageCategories && !category.system_key
              ? categoryEditHref(categoryId, category.type, currentHref)
              : undefined
          }
          parentHref={
            parent ? categoryDetailHref(parent.id, currentHref) : undefined
          }
          parentName={parent?.name}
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
