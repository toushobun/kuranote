import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { SpendingHeroCard } from "organisms/statistics/SpendingHeroCard/SpendingHeroCard";
import { transactionFlowColors } from "theme/transactionColors";
import type { Merchant } from "types/merchants";
import type { SpendingSummary } from "types/transactions";
import { formatAmount } from "utils/accounts";
import { getSpendingFlow, getSpendingMetrics } from "utils/spendingSummary";

/** 商家消费详情页（#1502）的首卡：头像、名称、分类，累计与笔数 / 月均 / 最近一次。 */
export function MerchantSpendingHero({
  editHref,
  merchant,
  summary,
}: {
  /** 能编辑商家时，右上角铅笔进编辑页。 */
  editHref?: string;
  merchant: Pick<Merchant, "display_name" | "icon_url" | "id" | "tags">;
  summary: SpendingSummary;
}) {
  const flow = getSpendingFlow(summary);
  return (
    <SpendingHeroCard
      amount={formatAmount(summary[flow], summary.currency)}
      amountColor={transactionFlowColors[flow].text}
      editHref={editHref}
      leading={
        <EntityAvatar
          iconUrl={merchant.icon_url}
          kind="merchant"
          name={merchant.display_name}
          size={56}
          toneKey={merchant.id}
        />
      }
      metrics={getSpendingMetrics(summary, flow)}
      missingRateCount={summary.missingRateCount}
      name={merchant.display_name}
      tags={merchant.tags.map((tag) => ({ id: tag.id, label: tag.name }))}
      totalLabel={spendingDetailMessages.totalLabels[flow]}
    />
  );
}
