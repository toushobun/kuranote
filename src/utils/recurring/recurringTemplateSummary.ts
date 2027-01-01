import { translate } from "i18n/translate";
import type { RecurringTemplate } from "internal/recurring";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
} from "types/transactions";

import { templateAmount } from "./recurringTemplate";

export type RecurringTemplateLookups = {
  accounts: readonly TransactionAccountOption[];
  categories: readonly TransactionCategoryOption[];
  merchants: readonly { icon_url: string | null; id: string; name: string }[];
};

export type RecurringTemplateSummary = {
  amount: number;
  avatar: {
    iconUrl: string | null;
    kind: "account" | "merchant";
    name: string;
    toneKey: string;
  };
  currency: string;
  /** 大致内容：分类（转账为空）。 */
  detail: string;
  title: string;
};

/** 列表与编辑页显示的一行：商家（或账户周转的两个账户）、金额、币种。 */
export function summarizeRecurringTemplate(
  template: RecurringTemplate,
  lookups: RecurringTemplateLookups,
): RecurringTemplateSummary {
  const account = (accountId: string) =>
    lookups.accounts.find((item) => item.id === accountId);
  if (template.type === "transfer") {
    const from = account(template.accountId);
    const to = account(template.transferTargetAccountId);
    const toName = to?.name ?? "";
    return {
      amount: template.transferAmount,
      avatar: {
        iconUrl: to?.icon_url ?? null,
        kind: "account",
        name: toName,
        toneKey: template.transferTargetAccountId,
      },
      currency: from?.currency ?? to?.currency ?? "",
      detail: "",
      title: `${from?.name ?? ""} → ${toName}`,
    };
  }
  const merchant = lookups.merchants.find(
    (item) => item.id === template.merchantId,
  );
  const categoryNames = [
    ...new Set(
      template.items.flatMap(
        (item) =>
          lookups.categories.find((category) => category.id === item.categoryId)
            ?.name ?? [],
      ),
    ),
  ];
  const title =
    merchant?.name ?? categoryNames[0] ?? translate("recurring.noMerchant");
  return {
    amount: templateAmount(template),
    avatar: {
      iconUrl: merchant?.icon_url ?? null,
      kind: "merchant",
      name: title,
      toneKey: template.merchantId ?? title,
    },
    currency: account(template.payments[0]?.accountId ?? "")?.currency ?? "",
    detail:
      categoryNames.length > 2
        ? translate("recurring.categoryListMore", {
            firstNames: categoryNames.slice(0, 2).join("、"),
            count: String(categoryNames.length),
          })
        : categoryNames.join("、"),
    title,
  };
}
