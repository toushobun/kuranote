import { routePaths } from "config/paths";

import { getSafeNextPath } from "./safeNextPath";

const returnToPaths = new Set<string>([
  routePaths.transactions,
  routePaths.transactionsSearch,
]);

/**
 * 记录页的返回目标（#1279）：只接受明细页与搜索页（可带查询参数），
 * 其余一律视为没有，由调用方回到明细页。
 */
export function getTransactionReturnTo(value: unknown): string | null {
  const path = getSafeNextPath(value);
  if (!path) return null;
  const pathname = path.split(/[?#]/, 1)[0];
  return returnToPaths.has(pathname) ? path : null;
}

/**
 * 明细列表的返回目标（#1337）：从统计页排行点进明细时带上，只接受统计页。
 */
export function getTransactionListReturnTo(value: unknown): string | null {
  const path = getSafeNextPath(value);
  if (!path) return null;
  return path.split(/[?#]/, 1)[0] === routePaths.statistics ? path : null;
}
