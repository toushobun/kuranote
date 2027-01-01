import { translate } from "i18n/translate";

export const accountTypes = [
  "cash",
  "bank",
  "credit_card",
  "e_money",
  "other",
] as const;

export type AccountType = (typeof accountTypes)[number];

/** 账户类型的中文标签：账户页面与数据导入导出共用这一份。 */
export const accountTypeOptions = [
  {
    label: translate("accountType.accountTypeOptions.cash.label"),
    value: "cash",
  },
  {
    label: translate("accountType.accountTypeOptions.bank.label"),
    value: "bank",
  },
  {
    label: translate("accountType.accountTypeOptions.credit_card.label"),
    value: "credit_card",
  },
  {
    label: translate("accountType.accountTypeOptions.e_money.label"),
    value: "e_money",
  },
  {
    label: translate("accountType.accountTypeOptions.other.label"),
    value: "other",
  },
] as const satisfies readonly { label: string; value: AccountType }[];

/** 导入说明与校验错误里列出的全部账户类型名称。 */
export const accountTypeLabelsText = accountTypeOptions
  .map((option) => option.label)
  .join("、");
