import { describe, expect, it, vi } from "vitest";

import { createMemoryQueueStorage } from "./queueStorage";
import {
  appliedEntryHoldMs,
  createTransactionSaveQueue,
  transactionSaveRetryDelaysMs,
} from "./transactionSaveQueue";
import type {
  SubmitQueuedTransaction,
  TransactionSaveQueueEntry,
} from "./types";

function createEntry(
  id: string,
  overrides: Partial<TransactionSaveQueueEntry> = {},
): TransactionSaveQueueEntry {
  return {
    attempts: 0,
    createdAt: Number(id.at(-1)),
    error: null,
    fields: [["note", id]],
    id: `00000000-0000-4000-8000-00000000000${id.at(-1)}`,
    ledgerId: "00000000-0000-4000-8000-000000000100",
    operation: "create",
    previewItem: null,
    status: "pending",
    targetRecordId: null,
    ...overrides,
  };
}

function setup({
  initial = [],
  online = true,
  submit,
}: {
  initial?: TransactionSaveQueueEntry[];
  online?: boolean;
  submit: SubmitQueuedTransaction;
}) {
  let time = 1_000;
  const timers: { callback: () => void; delayMs: number }[] = [];
  const storage = createMemoryQueueStorage(initial);
  const state = { online };
  const queue = createTransactionSaveQueue({
    isOnline: () => state.online,
    now: () => time,
    setTimer: (callback, delayMs) => {
      const timer = { callback, delayMs };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      timers.splice(timers.indexOf(timer as (typeof timers)[number]), 1);
    },
    storage,
    submit: vi.fn(submit),
  });
  return {
    advance(ms: number) {
      time += ms;
    },
    queue,
    state,
    storage,
    timers,
  };
}

const applied = (transactionRecordId: string) =>
  ({ status: "applied", transactionRecordId }) as const;

describe("createTransactionSaveQueue", () => {
  it("存进队列后按保存顺序逐笔上传，成功后从存储删除并短暂保留预览", async () => {
    const order: string[] = [];
    const { queue, storage, timers } = setup({
      submit: async ({ requestId }) => {
        order.push(requestId);
        return applied(`record-${requestId.at(-1)}`);
      },
    });
    const onApplied = vi.fn();
    const unsubscribe = queue.subscribeApplied(onApplied);
    await queue.enqueue(createEntry("e1"));
    await queue.enqueue(createEntry("e2"));
    await vi.waitFor(() => expect(order).toHaveLength(2));
    await vi.waitFor(() => expect(onApplied).toHaveBeenCalledTimes(2));
    unsubscribe();

    expect(order.map((id) => id.at(-1))).toEqual(["1", "2"]);
    await vi.waitFor(async () => expect(await storage.list()).toEqual([]));
    expect(queue.getSnapshot().map((item) => item.appliedRecordId)).toEqual([
      "record-1",
      "record-2",
    ]);
    expect(timers.map((timer) => timer.delayMs)).toEqual([
      appliedEntryHoldMs,
      appliedEntryHoldMs,
    ]);
    for (const timer of [...timers]) timer.callback();
    expect(queue.getSnapshot()).toEqual([]);
  });

  it("临时失败记下原因并按退避时间重试，期间不发后面的保存", async () => {
    const submit = vi
      .fn<SubmitQueuedTransaction>()
      .mockResolvedValueOnce({ error: "服务器忙", status: "retry" })
      .mockResolvedValue(applied("record-1"));
    const { advance, queue, timers } = setup({ submit });
    await queue.enqueue(createEntry("e1"));
    await vi.waitFor(() =>
      expect(queue.getSnapshot()[0]).toMatchObject({
        attempts: 1,
        error: "服务器忙",
        status: "pending",
        uploading: false,
      }),
    );
    expect(timers.map((timer) => timer.delayMs)).toEqual([
      transactionSaveRetryDelaysMs[0],
    ]);

    advance(transactionSaveRetryDelaysMs[0]);
    timers.shift()?.callback();
    await vi.waitFor(() =>
      expect(queue.getSnapshot()[0]?.appliedRecordId).toBe("record-1"),
    );
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it("请求抛错（断网、请求被挂起）按临时失败处理，用同一个请求 ID 重发", async () => {
    const requestIds: string[] = [];
    const { queue } = setup({
      submit: async ({ requestId }) => {
        requestIds.push(requestId);
        if (requestIds.length === 1) throw new TypeError("Failed to fetch");
        return applied("record-1");
      },
    });
    await queue.enqueue(createEntry("e1"));
    await vi.waitFor(() =>
      expect(queue.getSnapshot()[0]?.error).toBe(
        "网络连接失败，稍后会自动重试。",
      ),
    );
    await queue.retryNow();
    await vi.waitFor(() => expect(requestIds).toHaveLength(2));
    expect(new Set(requestIds).size).toBe(1);
  });

  it("被服务器拒绝的保存停下等用户处理，不挡住后面的保存；只有点这一笔重试才重新上传", async () => {
    let calls = 0;
    const submit = vi.fn<SubmitQueuedTransaction>(async ({ requestId }) => {
      calls += 1;
      return requestId.endsWith("1") && calls === 1
        ? { error: "账户已归档", status: "rejected" }
        : applied(`record-${requestId.at(-1)}`);
    });
    const { queue } = setup({ submit });
    await queue.enqueue(createEntry("e1"));
    await queue.enqueue(createEntry("e2"));
    await vi.waitFor(() =>
      expect(
        queue.getSnapshot().map((item) => [item.status, item.appliedRecordId]),
      ).toEqual([
        ["rejected", null],
        ["pending", "record-2"],
      ]),
    );

    await queue.retryNow();
    expect(submit).toHaveBeenCalledTimes(2);

    await queue.retryNow(createEntry("e1").id);
    await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(3));
  });

  it("没有网络时不上传，网络恢复后重试", async () => {
    const submit = vi.fn<SubmitQueuedTransaction>(async () =>
      applied("record-1"),
    );
    const { queue, state } = setup({ online: false, submit });
    await queue.enqueue(createEntry("e1"));
    expect(submit).not.toHaveBeenCalled();

    state.online = true;
    await queue.retryNow();
    expect(submit).toHaveBeenCalledOnce();
  });

  it("打开 App 时读回上次没传完的保存继续上传", async () => {
    const submit = vi.fn<SubmitQueuedTransaction>(async () =>
      applied("record-1"),
    );
    const { queue } = setup({ initial: [createEntry("e1")], submit });
    queue.start();
    await vi.waitFor(() => expect(submit).toHaveBeenCalledOnce());
  });

  it("可按请求 ID 读出一笔，没有时返回 null", async () => {
    const { queue } = setup({
      initial: [createEntry("e1", { status: "rejected" })],
      submit: async () => applied("unused"),
    });
    await expect(queue.get(createEntry("e1").id)).resolves.toMatchObject({
      status: "rejected",
    });
    await expect(queue.get(createEntry("e2").id)).resolves.toBeNull();
  });

  it("放弃、清空会从存储删掉", async () => {
    const { queue, storage } = setup({
      initial: [
        createEntry("e1", { status: "rejected" }),
        createEntry("e2", { status: "rejected" }),
      ],
      submit: async () => applied("unused"),
    });
    await queue.discard(createEntry("e1").id);
    expect((await storage.list()).map((entry) => entry.id)).toEqual([
      createEntry("e2").id,
    ]);
    await queue.clear();
    expect(await storage.list()).toEqual([]);
    expect(queue.getSnapshot()).toEqual([]);
  });
});
