import { transactionCopyHref } from "config/paths";
import type { TransactionRowItem } from "types/transactions";

/** 记录行左滑「复制」（#1387）：还在上传的记录与余额调整不能复制。 */
export function transactionRowCopyHref(
  item: TransactionRowItem,
  returnTo: string | null,
) {
  if (item.uploadStatus || item.type === "balance_adjustment") return undefined;
  return transactionCopyHref({
    method: item.type === "transfer" ? "transfer" : "merchant",
    recordId: item.id,
    returnTo,
  });
}
