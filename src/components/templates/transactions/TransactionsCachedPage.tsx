"use client";

import type { ComponentProps } from "react";

import { createCachedPage } from "lib/pageCache/createCachedPage";

import { TransactionsTemplate } from "./Transactions";

type Props = ComponentProps<typeof TransactionsTemplate>;

// 明细页本地缓存（#1171 追加）：分组与筛选不同各存一份；保存结果提示不进缓存。
// 右上角是搜索、筛选按钮，「获取最新信息」放在标题旁。
const transactionsCache = createCachedPage<
  Pick<
    Props,
    | "deleteTransactionsAction"
    | "loadFilteredGroupItemsAction"
    | "loadFilteredGroupsAction"
    | "loadGroupViewAction"
    | "loadMerchantTotalAction"
    | "saveResult"
  >,
  Pick<
    Props,
    | "errorMessage"
    | "filterOptions"
    | "initialFilters"
    | "initialMerchantTotal"
    | "returnTo"
    | "timeGroupView"
  >
>("transactions", TransactionsTemplate, {
  ignoredParams: ["result"],
  indicator: "inline",
});

export function TransactionsCachedView(
  props: ComponentProps<typeof transactionsCache.CachedPageView>,
) {
  return <transactionsCache.CachedPageView {...props} />;
}

export function TransactionsCachedFallback(
  props: ComponentProps<typeof transactionsCache.CachedPageFallback>,
) {
  return <transactionsCache.CachedPageFallback {...props} />;
}
