import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  archiveCategories,
  archiveCategory,
  createCategory,
  loadCategoryRecordCounts,
  mergeCategories,
  moveCategory,
  reorderCategories,
  updateCategory,
} from "internal/category/adapter/next/actions";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { CategoriesActionStateTemplate } from "templates/categories/CategoriesActionState";
import { categoryEditParam } from "config/paths";
import { getSafeNextPath } from "lib/navigation/safeNextPath";

export default async function CategoriesRoute({
  searchParams,
}: {
  searchParams: Promise<{ [categoryEditParam]?: string; returnTo?: string }>;
}) {
  const [noLedgerPage, query] = await Promise.all([
    loadNoLedgerPage("categories"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  // 从分类详情页的铅笔进来（#1528）：打开那个分类的编辑，编辑完回到详情页。
  const editCategoryId = query[categoryEditParam];

  // redirect() 属于页面边界，保留在这里；Service 不感知 Next.js 导航行为。
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  const dependencies = await createServerRequestDependencies();
  const container = createRequestContainer(dependencies);
  const view = await container.category.service.getCategoriesView({
    ledgerId: currentLedger.id,

    userId,
  });

  return (
    <CategoriesActionStateTemplate
      {...view}
      archiveCategoryAction={archiveCategory}
      createCategoryAction={createCategory}
      deleteCategoriesAction={archiveCategories}
      editRequest={
        editCategoryId
          ? {
              categoryId: editCategoryId,
              returnTo: getSafeNextPath(query.returnTo) ?? null,
            }
          : undefined
      }
      ledgerId={currentLedger.id}
      loadRecordCountsAction={loadCategoryRecordCounts}
      mergeCategoryAction={mergeCategories}
      moveCategoryAction={moveCategory}
      reorderCategoryAction={reorderCategories}
      updateCategoryAction={updateCategory}
    />
  );
}
