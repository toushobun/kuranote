import type { CreateTransactionFormValues } from "internal/transaction";
import type { TransactionFormInitialValues } from "organisms/transactions/TransactionForm/TransactionForm.types";
import type { TransferDraftValues } from "types/transactions";

export type TransactionRetryDraft =
  | { kind: "normal"; values: TransactionFormInitialValues }
  | { kind: "transfer"; values: TransferDraftValues };

const toAmount = (value: number | null) =>
  value === null ? "" : String(value);

/**
 * 被服务器拒绝的新增，带着原内容回到记一笔（#1270）。
 * 退款 / 报销关联需要原支出的详情，不带回，改完时重新选择。
 */
export function buildTransactionRetryDraft(
  values: CreateTransactionFormValues,
): TransactionRetryDraft {
  if (values.type === "transfer") {
    return {
      kind: "transfer",
      values: {
        accountId: values.accountId,
        note: values.note ?? "",
        transactionAt: values.transactionAt,
        transferAmount: toAmount(values.transferAmount),
        transferFeeAmount: toAmount(values.transferFeeAmount),
        transferTargetAccountId: values.transferTargetAccountId,
        transferTargetAmount: toAmount(values.transferTargetAmount),
        type: "transfer",
      },
    };
  }
  return {
    kind: "normal",
    values: {
      items: values.items.map((item) => ({
        amount: String(item.amount),
        categoryId: item.categoryId,
        ...(item.note ? { note: item.note } : {}),
        specialStatus: item.specialStatus ?? null,
      })),
      merchantId: values.merchantId ?? "",
      note: values.note ?? "",
      payments: values.payments,
      transactionAt: values.transactionAt,
      type: values.type,
    },
  };
}
