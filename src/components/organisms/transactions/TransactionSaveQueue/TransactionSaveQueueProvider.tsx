"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  createIndexedDbQueueStorage,
  createMemoryQueueStorage,
} from "utils/transactionSaveQueue/queueStorage";
import { submitQueuedTransaction } from "utils/transactionSaveQueue/submitQueuedTransaction";
import {
  createTransactionSaveQueue,
  type TransactionSaveQueue,
} from "utils/transactionSaveQueue/transactionSaveQueue";
import type {
  SubmitQueuedTransaction,
  TransactionSaveQueueItem,
} from "utils/transactionSaveQueue/types";

type TransactionSaveQueueContextValue = {
  /** 当前账本；放进队列的保存记下所属账本，上传时服务端再确认。 */
  ledgerId: string | null;
  queue: TransactionSaveQueue;
};

const TransactionSaveQueueContext =
  createContext<TransactionSaveQueueContextValue | null>(null);

const emptyQueueItems: TransactionSaveQueueItem[] = [];

function createBrowserQueue(submit: SubmitQueuedTransaction) {
  return createTransactionSaveQueue({
    isOnline: () => navigator.onLine,
    storage:
      typeof indexedDB === "undefined"
        ? createMemoryQueueStorage()
        : createIndexedDbQueueStorage(indexedDB),
    submit,
  });
}

/**
 * 记账保存的本地队列（#1270）：登录后的页面共用一个队列，打开 App、
 * 网络恢复、回到前台时自动继续上传。上传成功后刷新当前页面的数据。
 */
export function TransactionSaveQueueProvider({
  children,
  ledgerId,
  queue: givenQueue,
  submit = submitQueuedTransaction,
}: {
  children: ReactNode;
  ledgerId: string | null;
  /** Storybook 等预先放好内容的队列；不传时用浏览器存储。 */
  queue?: TransactionSaveQueue;
  submit?: SubmitQueuedTransaction;
}) {
  const router = useRouter();
  const [queue] = useState(() => givenQueue ?? createBrowserQueue(submit));
  const value = useMemo(() => ({ ledgerId, queue }), [ledgerId, queue]);

  useEffect(
    () => queue.subscribeApplied(() => router.refresh()),
    [queue, router],
  );

  useEffect(() => {
    queue.start();
    const retry = () => void queue.retryNow();
    const retryWhenVisible = () => {
      if (document.visibilityState === "visible") retry();
    };
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retryWhenVisible);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retryWhenVisible);
    };
  }, [queue]);

  return (
    <TransactionSaveQueueContext value={value}>
      {children}
    </TransactionSaveQueueContext>
  );
}

/** 没有队列（Storybook、单独测试组件）时返回 null，调用方退回原来的直接保存。 */
export function useTransactionSaveQueue() {
  return useContext(TransactionSaveQueueContext);
}

export function useTransactionSaveQueueItems() {
  const context = useContext(TransactionSaveQueueContext);
  return useSyncExternalStore(
    context?.queue.subscribe ?? subscribeNothing,
    context?.queue.getSnapshot ?? getEmptyQueueItems,
    getEmptyQueueItems,
  );
}

function subscribeNothing() {
  return () => undefined;
}

function getEmptyQueueItems() {
  return emptyQueueItems;
}
