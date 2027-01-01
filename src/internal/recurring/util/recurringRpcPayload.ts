import {
  toTransactionItemRpcPayload,
  toTransactionPaymentRpcPayload,
} from "internal/transaction";
import type { RecurringTemplate } from "internal/recurring/entity/recurringEntry";

/**
 * 自动记下时传给 create_recurring_entry_transaction 的内容（与记一笔保存时的 RPC 参数相同）。
 * 内容没填完整（待输入）时为 null。
 */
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
  const items = template.items.flatMap(
    ({ amount, categoryId, specialStatus }) =>
      amount === null || categoryId === null
        ? []
        : [toTransactionItemRpcPayload({ amount, categoryId, specialStatus })],
  );
  if (items.length !== template.items.length) return null;
  return {
    items,
    merchantId: template.merchantId,
    note: template.note,
    payments: toTransactionPaymentRpcPayload(template.payments),
    type: template.type,
  };
}
