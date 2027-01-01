import { translate } from "i18n/translate";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { ItemIconBadge } from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
import {
  SpendingHeroCard,
  type SpendingHeroTag,
} from "organisms/statistics/SpendingHeroCard/SpendingHeroCard";
import { transactionFlowColors } from "theme/transactionColors";
import type { CategoryTreeItem } from "types/categories";
import type { SpendingSummary } from "types/transactions";
import { formatAmount } from "utils/accounts";
import { getSpendingFlow, getSpendingMetrics } from "utils/spendingSummary";

/**
 * 分类详情页（#1528）的首卡：图标、名称，大分类下方「N 个小分类」、
 * 小分类下方「大分类 ›」，累计与笔数 / 月均 / 最近一次。
 */
export function CategorySpendingHero({
  category,
  editHref,
  parentHref,
  parentName,
  summary,
}: {
  category: CategoryTreeItem;
  /** 能编辑这个分类时，右上角铅笔打开分类管理的编辑弹窗。 */
  editHref?: string;
  /** 小分类：所属大分类详情页的网址。 */
  parentHref?: string;
  parentName?: string;
  summary: SpendingSummary;
}) {
  const flow = getSpendingFlow(summary);
  const tags: SpendingHeroTag[] =
    parentHref && parentName
      ? [{ href: parentHref, id: "parent", label: parentName }]
      : category.parent_id === null
        ? [
            {
              id: "children",
              label: translate("category.page.childCount", {
                count: String(category.children.length),
              }),
            },
          ]
        : [];
  return (
    <SpendingHeroCard
      amount={formatAmount(summary[flow], summary.currency)}
      amountColor={transactionFlowColors[flow].text}
      editHref={editHref}
      // 分类管理的编辑弹窗关闭后回到详情页，历史里不留两份详情页。
      editReplace
      leading={
        <ItemIconBadge
          background={transactionFlowColors[category.type].background}
          icon={category.icon_name}
          size={56}
        />
      }
      metrics={getSpendingMetrics(summary, flow)}
      missingRateCount={summary.missingRateCount}
      name={category.name}
      tags={tags}
      totalLabel={spendingDetailMessages.totalLabels[flow]}
    />
  );
}
