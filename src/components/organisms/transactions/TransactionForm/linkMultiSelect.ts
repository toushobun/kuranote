import {
  formatRefundMinorUnits,
  toRefundMinorUnits,
} from "internal/transaction";
import type { TransactionRefundCandidate } from "types/transactions";

/** 勾选 / 取消一笔原支出，保持勾选顺序（#1591）。 */
export function toggleLinkSelection(
  selection: TransactionRefundCandidate[],
  candidate: TransactionRefundCandidate,
) {
  return selection.some((item) => item.id === candidate.id)
    ? selection.filter((item) => item.id !== candidate.id)
    : [...selection, candidate];
}

/** 多选原支出的金额合计；任何一笔金额未定（汇率未到）时返回 null。 */
export function sumLinkAmounts(amounts: (string | null)[]) {
  let total = BigInt(0);
  for (const amount of amounts) {
    const units = amount === null ? null : toRefundMinorUnits(amount);
    if (units === null) return null;
    total += units;
  }
  return formatRefundMinorUnits(total);
}
