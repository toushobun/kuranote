"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type CompositionEvent,
  type FormEvent,
} from "react";

import { routePaths, transactionsSearchHref } from "config/paths";

export type UseTransactionSearchParams = {
  initialQuery: string;
};

/** 停止输入多久后自动搜索：既能实时出结果，又不会每个字都发请求。 */
export const transactionSearchDebounceMs = 300;

/**
 * 明细搜索框（#1283 实时搜索）：输入停顿后自动把搜索词写进 URL，由服务端重新读取按月份分组的结果（#1275）。
 * 中文 / 日文输入法选字过程中不搜索，选字确定后再搜索；回车与清除立即搜索。
 * 输入框文字只由用户操作改变，服务端结果晚到也不会覆盖还在输入的内容。
 */
export function useTransactionSearch({
  initialQuery,
}: UseTransactionSearchParams) {
  const router = useRouter();
  const [isSearching, startSearchTransition] = useTransition();
  const [inputValue, setInputValue] = useState(initialQuery);
  const requestedQueryRef = useRef(initialQuery);
  const isComposingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => cancelScheduledSearch, []);

  function cancelScheduledSearch() {
    if (timerRef.current === null) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }

  function searchNow(value: string) {
    cancelScheduledSearch();
    const nextQuery = value.trim();
    if (nextQuery === requestedQueryRef.current) return;
    requestedQueryRef.current = nextQuery;
    startSearchTransition(() => {
      router.replace(
        nextQuery
          ? transactionsSearchHref(nextQuery)
          : routePaths.transactionsSearch,
      );
    });
  }

  function scheduleSearch(value: string) {
    cancelScheduledSearch();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      searchNow(value);
    }, transactionSearchDebounceMs);
  }

  function changeInput(event: ChangeEvent<HTMLInputElement>) {
    const { value } = event.target;
    setInputValue(value);
    const nativeEvent = event.nativeEvent as Partial<InputEvent>;
    if (isComposingRef.current || nativeEvent.isComposing) {
      // 选字中的拼音 / 假名不是搜索词，等选字确定。
      cancelScheduledSearch();
      return;
    }
    scheduleSearch(value);
  }

  function startComposition() {
    isComposingRef.current = true;
    cancelScheduledSearch();
  }

  function endComposition(event: CompositionEvent<HTMLInputElement>) {
    isComposingRef.current = false;
    scheduleSearch(event.currentTarget.value);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchNow(inputValue);
  }

  function clearSearch() {
    setInputValue("");
    searchNow("");
  }

  return {
    changeInput,
    clearSearch,
    endComposition,
    inputValue,
    isSearching,
    startComposition,
    submitSearch,
  };
}
