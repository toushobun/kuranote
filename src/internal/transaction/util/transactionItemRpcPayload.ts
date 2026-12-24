import { toTransactionSpecialStatusStorageValue } from "internal/transaction/entity/transactionSpecialStatus";
import type { TransactionItemInput } from "internal/transaction/repository/transactionRepository";

/**
 * 明细转换为 RPC payload（`p_items` / `p_sibling_items` 的元素）。供
 * transactionRepository 与 linkedTransactionItemRepository 共用。
 */
export function toTransactionItemRpcPayload(item: TransactionItemInput) {
  return {
    amount: item.amount,
    categoryId: item.categoryId,
    id: item.id ?? null,
    note: item.note ?? null,
    ...(item.refundedItemId ? { refundedItemId: item.refundedItemId } : {}),
    ...(item.reimbursementItemId
      ? { reimbursementItemId: item.reimbursementItemId }
      : {}),
    ...(item.manuallySettled === undefined
      ? {}
      : { manuallySettled: item.manuallySettled }),
    specialStatus: toTransactionSpecialStatusStorageValue(
      item.specialStatus ?? null,
    ),
  };
}
