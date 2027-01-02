import {
  recurringTemplateReferences,
  type RecurringTemplate,
} from "internal/recurring";

type AccountOptionsView<Account> = {
  accountOptions: Account[];
  /** 停用的账户（#1597），不在 accountOptions 里。 */
  disabledAccountOptions: Account[];
};

/** 查名称用：记账可选的账户加上停用的账户（定期记账列表、首页待记账）。 */
export function allAccountOptions<Account>(view: AccountOptionsView<Account>) {
  return [...view.accountOptions, ...view.disabledAccountOptions];
}

/** 记账可选的账户；定期记账内容已用到的停用账户照常可选（#1597）。 */
export function accountOptionsForRecurring<Account extends { id: string }>(
  view: AccountOptionsView<Account>,
  template: RecurringTemplate | null | undefined,
) {
  if (!template) return view.accountOptions;
  const used = new Set(recurringTemplateReferences(template).accountIds);
  return [
    ...view.accountOptions,
    ...view.disabledAccountOptions.filter((account) => used.has(account.id)),
  ];
}
