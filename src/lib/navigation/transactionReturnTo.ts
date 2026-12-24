import { routePaths } from "config/paths";

import { getSafeNextPath } from "./safeNextPath";

// 记账页自身（记一笔、记录页）不作为返回目标，避免返回后又回到记账页。
const transactionPagePathPattern = new RegExp(
  `^${routePaths.transactions}/(?:new|[^/]+/edit)$`,
);

/**
 * 记录页的返回目标（#1279）：回到点进来的那个站内页面（首页、明细、搜索、操作记录等，可带查询参数）。
 * 站外网址与记账页自身视为没有，由调用方回到明细页。
 */
export function getTransactionReturnTo(value: unknown): string | null {
  const path = getSafeNextPath(value);
  if (!path) return null;
  const pathname = path.split(/[?#]/, 1)[0];
  return transactionPagePathPattern.test(pathname) ? null : path;
}

/**
 * 明细列表的返回目标（#1337）：从统计页排行点进明细时带上，只接受统计页。
 */
export function getTransactionListReturnTo(value: unknown): string | null {
  const path = getSafeNextPath(value);
  if (!path) return null;
  return path.split(/[?#]/, 1)[0] === routePaths.statistics ? path : null;
}
