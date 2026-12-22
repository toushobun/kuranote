import { transactionSaveQueueMessages } from "config/transactionSaveQueueMessages";
import type { QueuedTransactionResult } from "internal/transaction/adapter/next/queuedTransactionOperation";

import type { TransactionSaveQueueStorage } from "./queueStorage";
import type {
  SubmitQueuedTransaction,
  TransactionSaveQueueEntry,
  TransactionSaveQueueItem,
} from "./types";

/** 临时失败后的自动重试间隔：3 秒、10 秒、30 秒、1 分钟、2 分钟，之后每 5 分钟。 */
export const transactionSaveRetryDelaysMs = [
  3_000, 10_000, 30_000, 60_000, 120_000, 300_000,
];
/** 上传成功后等列表刷新出正式记录的最长时间。 */
export const appliedEntryHoldMs = 15_000;

type TransactionSaveQueueOptions = {
  storage: TransactionSaveQueueStorage;
  submit: SubmitQueuedTransaction;
  isOnline?: () => boolean;
  now?: () => number;
  setTimer?: (callback: () => void, delayMs: number) => unknown;
  clearTimer?: (timer: unknown) => void;
};

export type TransactionSaveQueue = ReturnType<
  typeof createTransactionSaveQueue
>;

/**
 * 记账保存的本地队列（#1270）：保存先写进存储并立刻返回，之后按保存顺序逐笔上传。
 * 临时失败（断网、服务器忙）按退避时间自动重试，不挡住后面的保存以外的操作；
 * 服务器拒绝的保存停在「需要处理」，由用户重试或放弃，不影响后面的保存上传。
 */
export function createTransactionSaveQueue({
  storage,
  submit,
  isOnline = () => true,
  now = Date.now,
  setTimer = (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimer = (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
}: TransactionSaveQueueOptions) {
  let entries: TransactionSaveQueueEntry[] = [];
  const applied = new Map<
    string,
    { entry: TransactionSaveQueueEntry; recordId: string | null }
  >();
  let uploadingId: string | null = null;
  let nextAttemptAt = 0;
  let retryTimer: unknown = null;
  let snapshot: TransactionSaveQueueItem[] = [];
  const listeners = new Set<() => void>();
  const appliedListeners = new Set<() => void>();
  let loaded: Promise<void> | null = null;
  let processing = false;

  function emit() {
    snapshot = [
      ...entries.map((entry) => ({
        ...entry,
        appliedRecordId: null,
        uploading: entry.id === uploadingId,
      })),
      ...[...applied.values()].map(({ entry, recordId }) => ({
        ...entry,
        appliedRecordId: recordId,
        uploading: false,
      })),
    ];
    for (const listener of listeners) listener();
  }

  async function replace(entry: TransactionSaveQueueEntry) {
    await storage.put(entry);
    entries = entries.map((item) => (item.id === entry.id ? entry : item));
    emit();
  }

  async function remove(id: string) {
    await storage.remove(id);
    entries = entries.filter((item) => item.id !== id);
    emit();
  }

  function scheduleRetry(delayMs: number) {
    if (retryTimer !== null) clearTimer(retryTimer);
    nextAttemptAt = now() + delayMs;
    retryTimer = setTimer(() => {
      retryTimer = null;
      void process();
    }, delayMs);
  }

  async function uploadOne(entry: TransactionSaveQueueEntry) {
    uploadingId = entry.id;
    emit();
    let result: QueuedTransactionResult;
    try {
      result = await submit({
        fields: entry.fields,
        ledgerId: entry.ledgerId,
        operation: entry.operation,
        requestId: entry.id,
      });
    } catch {
      // 网络中断、切到后台时请求被挂起等：结果不确定，靠请求 ID 重发。
      result = {
        error: transactionSaveQueueMessages.networkFailed,
        status: "retry",
      };
    } finally {
      uploadingId = null;
    }
    if (result.status === "applied") {
      applied.set(entry.id, { entry, recordId: result.transactionRecordId });
      setTimer(() => {
        applied.delete(entry.id);
        emit();
      }, appliedEntryHoldMs);
      await remove(entry.id);
      for (const listener of appliedListeners) listener();
      return true;
    }
    const attempts = entry.attempts + 1;
    if (result.status === "rejected") {
      await replace({
        ...entry,
        attempts,
        error: result.error,
        status: "rejected",
      });
      return true;
    }
    await replace({ ...entry, attempts, error: result.error });
    scheduleRetry(
      transactionSaveRetryDelaysMs[
        Math.min(attempts, transactionSaveRetryDelaysMs.length) - 1
      ],
    );
    return false;
  }

  async function process() {
    await load();
    if (processing) return;
    processing = true;
    try {
      while (isOnline() && now() >= nextAttemptAt) {
        const next = entries.find((entry) => entry.status === "pending");
        if (!next) break;
        if (!(await uploadOne(next))) break;
      }
    } finally {
      processing = false;
    }
  }

  function load() {
    loaded ??= storage.list().then((stored) => {
      entries = stored;
      emit();
    });
    return loaded;
  }

  return {
    /** 读回上次没传完的保存并开始上传。 */
    start() {
      void process();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return snapshot;
    },
    /** 有记录上传成功后通知（刷新页面数据）。 */
    subscribeApplied(listener: () => void) {
      appliedListeners.add(listener);
      return () => {
        appliedListeners.delete(listener);
      };
    },
    /** 存进队列后立刻返回；上传在后台进行。 */
    async enqueue(entry: TransactionSaveQueueEntry) {
      await load();
      await storage.put(entry);
      entries = [...entries.filter((item) => item.id !== entry.id), entry];
      emit();
      nextAttemptAt = 0;
      void process();
    },
    /**
     * 网络恢复、回到 App 时马上再试；点某一笔的「立即重试」（传 id）时，
     * 被服务器拒绝的这一笔也重新排队。
     */
    async retryNow(id?: string) {
      await load();
      const rejected = entries.filter(
        (entry) => entry.status === "rejected" && entry.id === id,
      );
      for (const entry of rejected)
        await replace({ ...entry, status: "pending" });
      if (retryTimer !== null) clearTimer(retryTimer);
      retryTimer = null;
      nextAttemptAt = 0;
      await process();
    },
    /** 读出一笔还没上传的保存（待上传页「修改后重新保存」用）。 */
    async get(id: string) {
      await load();
      return entries.find((entry) => entry.id === id) ?? null;
    },
    /** 放弃一笔还没上传的保存。 */
    async discard(id: string) {
      await load();
      await remove(id);
    },
    /** 退出登录时清空，避免换账号后把上一个账号的保存传上去。 */
    async clear() {
      await load();
      await storage.clear();
      entries = [];
      emit();
    },
  };
}
