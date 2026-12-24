"use client";

import { useSearchParams } from "next/navigation";

import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";

/** 记一笔 / 记录页网址里的 returnTo：点进来的页面（#1279、#1373），没有时为 null。 */
export function useTransactionReturnTo() {
  return getTransactionReturnTo(useSearchParams()?.get("returnTo"));
}
