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
import { transactionSaveResultMessages } from "config/transactionMessages";
import { transactionSaveQueueMessages } from "config/transactionSaveQueueMessages";
import type { QueuedTransactionOperation } from "internal/transaction/adapter/next/queuedTransactionOperation";
import { ProgressFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { submitQueuedTransaction } from "utils/transactionSaveQueue/submitQueuedTransaction";
import {
  createTransactionSaveQueue,
  type TransactionSaveQueue,
} from "utils/transactionSaveQueue/transactionSaveQueue";
import type {
  SubmitQueuedTransaction,
  TransactionSaveQueueItem,
} from "utils/transactionSaveQueue/types";

/** 刚点了保存的那一笔：回到列表后提示从「保存中」变成「保存成功」。 */
type SavedNotice = { id: string; operation: QueuedTransactionOperation };

type TransactionSaveQueueContextValue = {
  /** 当前账本；放进队列的保存记下所属账本，上传时服务端再确认。 */
  ledgerId: string | null;
  notifySaved: (notice: SavedNotice) => void;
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
  const [savedNotice, setSavedNotice] = useState<SavedNotice | null>(null);
  const value = useMemo(
    () => ({ ledgerId, notifySaved: setSavedNotice, queue }),
    [ledgerId, queue],
  );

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
      <SavedNoticeFeedback
        notice={savedNotice}
        onClose={() => setSavedNotice(null)}
        queue={queue}
      />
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

const successMessagesByOperation: Record<
  QueuedTransactionOperation,
  { description?: string; title: string }
> = {
  create: transactionSaveResultMessages.created,
  saveEdit: transactionSaveResultMessages.updated,
  updateBalanceAdjustment: transactionSaveResultMessages.updated,
  void: transactionSaveResultMessages.deleted,
};

function SavedNoticeFeedback({
  notice,
  onClose,
  queue,
}: {
  notice: SavedNotice | null;
  onClose: () => void;
  queue: TransactionSaveQueue;
}) {
  const items = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    getEmptyQueueItems,
  );
  const item = notice
    ? items.find((queueItem) => queueItem.id === notice.id)
    : undefined;
  const tone =
    item?.appliedRecordId != null
      ? "success"
      : item?.status === "rejected"
        ? "error"
        : "pending";
  const text =
    tone === "success" && notice
      ? successMessagesByOperation[notice.operation]
      : tone === "error"
        ? {
            description: item?.error ?? "",
            title: transactionSaveQueueMessages.saveFailedTitle,
          }
        : {
            description: transactionSaveQueueMessages.savingDescription,
            title: transactionSaveQueueMessages.savingTitle,
          };
  return (
    <ProgressFeedbackDialog
      bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
      description={text.description}
      onClose={onClose}
      open={Boolean(item)}
      title={text.title}
      tone={tone}
    />
  );
}

function subscribeNothing() {
  return () => undefined;
}

function getEmptyQueueItems() {
  return emptyQueueItems;
}
