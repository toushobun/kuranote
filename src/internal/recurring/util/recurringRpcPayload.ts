import {
  toTransactionItemRpcPayload,
  toTransactionPaymentRpcPayload,
} from "internal/transaction";
import type { RecurringTemplate } from "internal/recurring/entity/recurringEntry";

/** 自动记下时传给 create_recurring_entry_transaction 的内容（与记一笔保存时的 RPC 参数相同）。 */
export function toRecurringRpcPayload(template: RecurringTemplate) {
  if (template.type === "transfer") {
    return {
      amount: template.transferAmount,
      feeAmount: template.transferFeeAmount,
      fromAccountId: template.accountId,
      note: template.note,
      toAccountId: template.transferTargetAccountId,
      toAmount: template.transferTargetAmount,
      type: "transfer" as const,
    };
  }
  return {
    items: template.items.map((item) =>
      toTransactionItemRpcPayload({
        amount: item.amount ?? 0,
        categoryId: item.categoryId,
        specialStatus: item.specialStatus,
      }),
    ),
    merchantId: template.merchantId,
    note: template.note,
    payments: toTransactionPaymentRpcPayload(template.payments),
    type: template.type,
  };
}
