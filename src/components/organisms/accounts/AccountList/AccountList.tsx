import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { accountDetailHref } from "config/paths";
import { AccountCard } from "molecules/accounts/AccountCard";
import { EmptyState } from "molecules/ui/EmptyState";
import type { Account } from "types/accounts";
import { translate } from "i18n/translate";

type AccountListProps = {
  accounts: Account[];
  emptyDescription?: string;
  emptyTitle?: string;
  /** 详情页「返回」回到的网址（带筛选的列表）；不传时回账户管理。 */
  returnTo?: string;
};

/** 账户卡片列表：点卡片进入账户详情页（#1528）；停用的账户排在最后（#1597）。 */
export function AccountList({
  accounts,
  emptyDescription = translate("accountUi.AccountList.emptyDescription"),
  emptyTitle = translate("accountUi.AccountList.emptyTitle"),
  returnTo,
}: AccountListProps) {
  if (accounts.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const orderedAccounts = [
    ...accounts.filter((account) => !account.is_disabled),
    ...accounts.filter((account) => account.is_disabled),
  ];

  return (
    <DataItemCardList>
      {orderedAccounts.map((account) => (
        <AccountCard
          key={account.id}
          id={account.id}
          iconUrl={account.icon_url}
          name={account.name}
          type={account.type}
          currency={account.currency}
          holders={account.holders}
          disabled={account.is_disabled}
          currentBalance={account.current_balance}
          href={accountDetailHref(account.id, returnTo)}
        />
      ))}
    </DataItemCardList>
  );
}
