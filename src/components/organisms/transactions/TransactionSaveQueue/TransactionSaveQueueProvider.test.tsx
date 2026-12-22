import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMemoryQueueStorage } from "utils/transactionSaveQueue/queueStorage";
import { createTransactionSaveQueue } from "utils/transactionSaveQueue/transactionSaveQueue";
import type { QueuedTransactionResult } from "internal/transaction/adapter/next/queuedTransactionOperation";

const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch: vi.fn(), refresh: mocks.refresh }),
}));

import {
  TransactionSaveQueueProvider,
  useTransactionSaveQueue,
} from "./TransactionSaveQueueProvider";

const ledgerId = "00000000-0000-4000-8000-000000000100";
const requestId = "00000000-0000-4000-8000-000000000001";

afterEach(() => {
  cleanup();
});

function setup() {
  let resolveSubmit: (result: QueuedTransactionResult) => void = () => {};
  const queue = createTransactionSaveQueue({
    storage: createMemoryQueueStorage(),
    submit: () =>
      new Promise((resolve) => {
        resolveSubmit = resolve;
      }),
  });
  let context: ReturnType<typeof useTransactionSaveQueue> = null;
  function Probe() {
    context = useTransactionSaveQueue();
    return null;
  }
  render(
    <TransactionSaveQueueProvider ledgerId={ledgerId} queue={queue}>
      <Probe />
    </TransactionSaveQueueProvider>,
  );
  async function save(operation: "create" | "void") {
    await act(async () => {
      await queue.enqueue({
        attempts: 0,
        createdAt: 0,
        error: null,
        fields: [],
        id: requestId,
        ledgerId,
        operation,
        previewItem: null,
        status: "pending",
        targetRecordId: null,
      });
      context?.notifySaved({ id: requestId, operation });
    });
  }
  return {
    resolve: (result: QueuedTransactionResult) =>
      act(async () => {
        resolveSubmit(result);
      }),
    save,
  };
}

describe("TransactionSaveQueueProvider", () => {
  it("刚保存的那一笔先提示保存中，上传成功后变成成功并刷新页面数据", async () => {
    const { resolve, save } = setup();
    await save("create");
    expect(screen.getByText("保存中…")).toBeInTheDocument();

    await resolve({ status: "applied", transactionRecordId: "record-1" });
    expect(await screen.findByText("记账成功")).toBeInTheDocument();
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("被服务器拒绝时提示没有保存成功和原因", async () => {
    const { resolve, save } = setup();
    await save("void");
    await resolve({ error: "这笔记录已被删除", status: "rejected" });
    expect(await screen.findByText("没有保存成功")).toBeInTheDocument();
    expect(screen.getByText("这笔记录已被删除")).toBeInTheDocument();
  });
});
