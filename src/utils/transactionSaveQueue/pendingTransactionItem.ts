import type { CreateTransactionFormValues } from "internal/transaction";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionListItem,
  TransactionMerchantOption,
} from "types/transactions";
import { transactionSharedPaymentMessages } from "utils/transactionMessages";

/** 预览待上传记录时查名字用的选项（记账页本来就有）。 */
export type PendingTransactionLookups = {
  accounts: readonly TransactionAccountOption[];
  categories?: readonly TransactionCategoryOption[];
  merchants?: readonly TransactionMerchantOption[];
};

function toMinorUnits(amount: number) {
  return Math.round(amount * 100);
}

function fromMinorUnits(units: number) {
  return String(units / 100);
}

/**
 * 用保存时的表单值拼出列表行（#1270）：上传完成前先显示在列表里。
 * 只用于显示，金额汇总、余额等仍以服务器计算为准。
 */
export function buildPendingTransactionItem({
  createdAt,
  id,
  lookups,
  values,
}: {
  createdAt: number;
  id: string;
  lookups: PendingTransactionLookups;
  values: CreateTransactionFormValues;
}): TransactionListItem {
  const findAccount = (accountId: string) =>
    lookups.accounts.find((account) => account.id === accountId);
  const base = {
    converted_amount: null,
    created_at: new Date(createdAt).toISOString(),
    id,
    note: values.note,
    recorder_name: null,
    transaction_at: values.transactionAt,
  };

  if (values.type === "transfer") {
    const source = findAccount(values.accountId);
    const target = findAccount(values.transferTargetAccountId);
    return {
      ...base,
      account_currency: source?.currency ?? "",
      account_name: source?.name ?? "",
      amount: String(values.transferAmount),
      categoryItems: [],
      merchant_icon_url: null,
      merchant_name: null,
      ...(values.transferFeeAmount
        ? { transferFeeAmount: String(values.transferFeeAmount) }
        : {}),
      ...(values.transferTargetAmount !== null && target
        ? {
            transferTargetAmount: String(values.transferTargetAmount),
            transferTargetCurrency: target.currency,
          }
        : {}),
      type: "transfer",
    };
  }

  const firstAccount = findAccount(values.payments[0]?.accountId ?? "");
  const accountName = firstAccount?.name ?? "";
  const merchant = lookups.merchants?.find(
    (option) => option.id === values.merchantId,
  );
  let signedTotal = 0;
  const categoryItems = values.items.map((item) => {
    const category = lookups.categories?.find(
      (option) => option.id === item.categoryId,
    );
    const categoryType = category?.type ?? values.type;
    signedTotal +=
      categoryType === "income"
        ? toMinorUnits(item.amount)
        : -toMinorUnits(item.amount);
    return {
      amount: String(item.amount),
      categoryIconName: category?.iconName ?? null,
      categoryName: category?.name ?? "",
      categoryType,
      parentCategoryName: category?.parentName ?? null,
    };
  });

  return {
    ...base,
    account_currency: firstAccount?.currency ?? "",
    account_name:
      values.payments.length > 1
        ? transactionSharedPaymentMessages.multipleAccounts(
            accountName,
            values.payments.length,
          )
        : accountName,
    amount: fromMinorUnits(Math.abs(signedTotal)),
    categoryItems,
    merchant_icon_url: merchant?.icon_url ?? null,
    merchant_id: values.merchantId,
    merchant_name: merchant?.name ?? null,
    type: signedTotal > 0 ? "income" : "expense",
  };
}
