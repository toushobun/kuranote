"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { routePaths, transactionsSearchHref } from "config/paths";

export type UseTransactionSearchParams = {
  initialQuery: string;
};

/** 明细搜索框：提交与清除都写进 URL，由服务端重新读取按月份分组的结果（#1275）。 */
export function useTransactionSearch({
  initialQuery,
}: UseTransactionSearchParams) {
  const router = useRouter();
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [inputValue, setInputValue] = useState(initialQuery);

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setInputValue(initialQuery);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextQuery = inputValue.trim();
    router.replace(
      nextQuery
        ? transactionsSearchHref(nextQuery)
        : routePaths.transactionsSearch,
    );
  }

  function clearSearch() {
    setInputValue("");
    router.replace(routePaths.transactionsSearch);
  }

  return {
    clearSearch,
    inputValue,
    setInputValue,
    submitSearch,
  };
}
