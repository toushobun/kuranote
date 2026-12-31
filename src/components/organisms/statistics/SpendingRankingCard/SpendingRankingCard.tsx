"use client";

import { useState } from "react";

import { categoryDetailHref, merchantDetailHref } from "config/paths";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import type { StatisticsRankingKind } from "config/statisticsMessages";
import { StatisticsRankingCard } from "organisms/statistics/StatisticsRankingCard/StatisticsRankingCard";
import type { StatisticsRankItem } from "types/statistics";

type SpendingRankingCardProps = {
  categoryRanking: readonly StatisticsRankItem[];
  currency: string;
  merchantRanking: readonly StatisticsRankItem[];
  /** 点一项进分类 / 商家详情后「返回」回到的网址（当前详情页）。 */
  returnTo: string;
  /** 商家排行的占比分母（详情页的累计）。 */
  total: string;
};

/** 分类 / 账户详情页（#1528）的分类 | 商家排行：点一项进那个分类或商家的详情。 */
export function SpendingRankingCard({
  categoryRanking,
  currency,
  merchantRanking,
  returnTo,
  total,
}: SpendingRankingCardProps) {
  const [kind, setKind] = useState<StatisticsRankingKind>("category");
  return (
    <StatisticsRankingCard
      categoryRanking={categoryRanking}
      currency={currency}
      emptyDescription={spendingDetailMessages.rankingEmpty}
      itemHref={(itemKind, itemId) =>
        itemKind === "category"
          ? categoryDetailHref(itemId, returnTo)
          : merchantDetailHref(itemId, returnTo)
      }
      kind={kind}
      merchantRanking={merchantRanking}
      onKindChange={setKind}
      total={total}
    />
  );
}
