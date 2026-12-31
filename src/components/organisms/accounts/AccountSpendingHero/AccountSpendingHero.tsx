import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { SpendingHeroCard } from "organisms/statistics/SpendingHeroCard/SpendingHeroCard";
import type { Account } from "types/accounts";
import type { SpendingSummary } from "types/transactions";
import {
  formatAccountHolderChipLabel,
  formatAmount,
  getAccountTypeLabel,
} from "utils/accounts";
import { getAccountSpendingMetrics } from "utils/spendingSummary";

/**
 * 账户详情页（#1528）的首卡：头像、名称、类型 / 持有人，当前余额与
 * 本月支出 / 本月收入 / 笔数。
 */
export function AccountSpendingHero({
  account,
  editHref,
  summary,
}: {
  account: Pick<
    Account,
    | "current_balance"
    | "currency"
    | "holders"
    | "icon_url"
    | "id"
    | "name"
    | "type"
  >;
  /** 能管理账户时，右上角铅笔进编辑页。 */
  editHref?: string;
  summary: SpendingSummary;
}) {
  return (
    <SpendingHeroCard
      amount={formatAmount(account.current_balance, account.currency)}
      amountColor="var(--user-theme-balance-text)"
      editHref={editHref}
      leading={
        <EntityAvatar
          iconUrl={account.icon_url}
          kind="account"
          name={account.name}
          size={56}
          toneKey={account.id}
        />
      }
      metrics={getAccountSpendingMetrics(summary)}
      missingRateCount={summary.missingRateCount}
      name={account.name}
      tags={[
        { id: "type", label: getAccountTypeLabel(account.type) },
        ...account.holders.map((holder) => ({
          id: holder.id,
          label: formatAccountHolderChipLabel(holder),
        })),
      ]}
      totalLabel={spendingDetailMessages.balanceLabel}
    />
  );
}
