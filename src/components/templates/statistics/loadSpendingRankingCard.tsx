import { loadMerchantOptions } from "internal/merchant/adapter/next/loadMerchantsView";
import { loadSpendingRanking } from "internal/transaction/adapter/next/loadTransactionViews";
import { SpendingRankingCard } from "organisms/statistics/SpendingRankingCard/SpendingRankingCard";
import type { CategoryTreeItem } from "types/categories";
import type { SpendingSubject, SpendingSummary } from "types/transactions";
import {
  buildCategoryRankDetails,
  buildSpendingRankItems,
  getSpendingFlow,
} from "utils/spendingSummary";

/**
 * 大分类 / 账户详情页（#1528）的分类 | 商家排行：读取累计排行并配上图标。
 * 都没有金额时不显示。
 */
export async function loadSpendingRankingCard({
  categories,
  returnTo,
  subject,
  summary,
  withParentName,
}: {
  /** 分类树（取小分类的图标与所属大分类）。 */
  categories: readonly CategoryTreeItem[];
  returnTo: string;
  subject: SpendingSubject;
  summary: SpendingSummary;
  /** 小分类名称前带所属大分类（账户详情页）。 */
  withParentName: boolean;
}) {
  const [ranking, merchants] = await Promise.all([
    loadSpendingRanking(subject),
    loadMerchantOptions(),
  ]);
  const flow = getSpendingFlow(summary);
  const categoryRanking = buildSpendingRankItems(
    ranking.categories,
    flow,
    buildCategoryRankDetails(categories, withParentName),
  );
  const merchantRanking = buildSpendingRankItems(
    ranking.merchants,
    flow,
    new Map(merchants.map(({ icon_url, id }) => [id, { iconUrl: icon_url }])),
  );
  if (categoryRanking.length === 0 && merchantRanking.length === 0) {
    return null;
  }
  return (
    <SpendingRankingCard
      categoryRanking={categoryRanking}
      currency={ranking.currency}
      merchantRanking={merchantRanking}
      returnTo={returnTo}
      total={summary[flow]}
    />
  );
}
