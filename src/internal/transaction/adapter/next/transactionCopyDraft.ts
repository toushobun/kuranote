import type {
  BalanceAdjustmentEditInitialValues,
  TransactionPayment,
  TransactionSpecialStatus,
} from "internal/transaction";
import type {
  TransactionType,
  TransferEditInitialValues,
} from "types/transactions";
import type { TransactionRetryDraft } from "utils/transactionSaveQueue/retryDraft";

/** 编辑页读出的记录内容中，复制用得到的部分。 */
type TransactionCopySource =
  | BalanceAdjustmentEditInitialValues
  | TransferEditInitialValues
  | {
      items: {
        amount: string;
        categoryId: string;
        note?: string;
        specialStatus?: TransactionSpecialStatus | null;
      }[];
      merchantId: string;
      note: string;
      payments: TransactionPayment[];
      type: TransactionType;
    };

/**
 * 明细左滑「复制」（#1387）：把已有记录的内容带到记一笔。
 * 时间留空（打开后填当前时间）；不带照片与退款 / 报销关联，明细只保留「待报销」标记。
 * 余额调整不能复制。
 */
export function buildTransactionCopyDraft(
  values: TransactionCopySource,
): TransactionRetryDraft | null {
  if (values.type === "balance_adjustment") return null;
  if (values.type === "transfer") {
    return {
      kind: "transfer",
      values: {
        accountId: values.accountId,
        note: values.note,
        transactionAt: "",
        transferAmount: values.transferAmount,
        transferFeeAmount: values.transferFeeAmount,
        transferTargetAccountId: values.transferTargetAccountId,
        transferTargetAmount: values.transferTargetAmount,
        type: "transfer",
      },
    };
  }
  return {
    kind: "normal",
    values: {
      items: values.items.map((item) => ({
        amount: item.amount,
        categoryId: item.categoryId,
        ...(item.note ? { note: item.note } : {}),
        specialStatus:
          item.specialStatus === "pendingReimbursement"
            ? "pendingReimbursement"
            : null,
      })),
      merchantId: values.merchantId,
      note: values.note,
      payments: values.payments,
      transactionAt: "",
      type: values.type,
    },
  };
}
