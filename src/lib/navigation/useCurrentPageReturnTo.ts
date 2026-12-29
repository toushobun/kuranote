"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { getTransactionReturnTo } from "./transactionReturnTo";

/** 点进下一层页面时带上的返回目标：当前页面网址（含筛选与搜索词，#1279）。 */
export function useCurrentPageReturnTo() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (!pathname) return null;
  const query = searchParams?.toString();
  return getTransactionReturnTo(query ? `${pathname}?${query}` : pathname);
}
