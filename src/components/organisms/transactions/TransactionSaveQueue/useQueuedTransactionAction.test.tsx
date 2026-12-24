import { act, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveAndLeaveField } from "config/unsavedChanges";
import { unsavedChangesMessages } from "config/unsavedChangesMessages";
import type { TransactionActionState } from "types/transactions";

const mocks = vi.hoisted(() => ({
  previewQueuedTransactionSave: vi.fn(),
  redirect: vi.fn((href: string) => {
    throw new Error(`NEXT_REDIRECT:${href}`);
  }),
  router: { prefetch: vi.fn(), refresh: vi.fn() },
  submit: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
  useRouter: () => mocks.router,
  RedirectType: { push: "push", replace: "replace" },
}));

vi.mock("internal/transaction/adapter/next/queuedTransactionOperation", () => ({
  previewQueuedTransactionSave: mocks.previewQueuedTransactionSave,
}));

import {
  TransactionSaveQueueProvider,
  useTransactionSaveQueue,
  useTransactionSaveQueueItems,
} from "./TransactionSaveQueueProvider";
import { useQueuedTransactionAction } from "./useQueuedTransactionAction";

const ledgerId = "00000000-0000-4000-8000-000000000100";
const initialState: TransactionActionState = {};
const lookups = {
  accounts: [{ currency: "JPY", id: "account-cash", name: "现金" }],
};
const values = {
  items: [{ amount: 500, categoryId: "category-food" }],
  merchantId: null,
  note: null,
  payments: [{ accountId: "account-cash", amount: "500" }],
  transactionAt: "2026-12-22T03:00:00.000Z",
  type: "expense",
};

function createFormData(entries: [string, string | Blob][]) {
  const formData = new FormData();
  for (const [name, value] of entries) formData.append(name, value);
  return formData;
}

function renderQueuedAction(
  fallbackAction = vi.fn(async () => initialState),
  queueLedgerId: string | null = ledgerId,
  replaceEntryId: string | null = null,
  returnTo?: string | null,
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TransactionSaveQueueProvider
      ledgerId={queueLedgerId}
      submit={mocks.submit}
    >
      {children}
    </TransactionSaveQueueProvider>
  );
  const view = renderHook(
    () => ({
      action: useQueuedTransactionAction(
        "create",
        fallbackAction,
        lookups,
        replaceEntryId,
        returnTo,
      ),
      items: useTransactionSaveQueueItems(),
      queue: useTransactionSaveQueue(),
    }),
    { wrapper },
  );
  return { fallbackAction, view };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.submit.mockReturnValue(new Promise(() => undefined));
  mocks.previewQueuedTransactionSave.mockReturnValue({
    ok: true,
    targetRecordId: null,
    values,
  });
});

describe("useQueuedTransactionAction", () => {
  it("校验通过后放进队列（不含照片文件与保存并退出标记）并跳回列表", async () => {
    const { fallbackAction, view } = renderQueuedAction();

    await act(async () => {
      await expect(
        view.result.current.action(
          initialState,
          createFormData([
            ["note", "午饭"],
            ["photo", new Blob(["x"])],
          ]),
        ),
      ).rejects.toThrow("NEXT_REDIRECT:/transactions");
    });

    expect(fallbackAction).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/transactions", "push");
    const [item] = view.result.current.items;
    expect(item).toMatchObject({
      fields: [["note", "午饭"]],
      ledgerId,
      operation: "create",
      status: "pending",
      targetRecordId: null,
    });
    expect(item?.previewItem).toMatchObject({
      account_name: "现金",
      amount: "500",
      id: item?.id,
    });
    expect(mocks.submit).toHaveBeenCalledWith(
      expect.objectContaining({ operation: "create", requestId: item?.id }),
    );
    expect(screen.getByText("保存中…")).toBeInTheDocument();
  });

  it("打开时预读保存后要回到的明细页，回去时不用等服务器", () => {
    renderQueuedAction();
    expect(mocks.router.prefetch).toHaveBeenCalledWith(
      "/transactions",
      expect.objectContaining({ kind: "full" }),
    );
  });

  it("没有当前账本（直接保存）时不预读", () => {
    renderQueuedAction(undefined, null);
    expect(mocks.router.prefetch).not.toHaveBeenCalled();
  });

  it("保存并退出时不跳转，返回成功状态交给未保存守卫", async () => {
    const { view } = renderQueuedAction();
    let state: TransactionActionState | undefined;
    await act(async () => {
      state = await view.result.current.action(
        initialState,
        createFormData([[saveAndLeaveField, "true"]]),
      );
    });
    expect(state?.success).toBe(unsavedChangesMessages.saveSuccess);
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(view.result.current.items[0]?.fields).toEqual([]);
  });

  it("改完重新保存时，新的保存进队列后删掉被拒绝的那一笔", async () => {
    const oldId = "00000000-0000-4000-8000-000000000999";
    const { view } = renderQueuedAction(undefined, ledgerId, oldId);
    await act(async () => {
      await view.result.current.queue?.queue.enqueue({
        attempts: 1,
        createdAt: 0,
        error: "数据有误",
        fields: [],
        id: oldId,
        ledgerId,
        operation: "create",
        previewItem: null,
        status: "rejected",
        targetRecordId: null,
      });
    });
    expect(view.result.current.items.map((item) => item.id)).toEqual([oldId]);

    await act(async () => {
      await view.result.current
        .action(initialState, createFormData([]))
        .catch(() => undefined);
    });
    expect(view.result.current.items).toHaveLength(1);
    expect(view.result.current.items[0]?.id).not.toBe(oldId);
  });

  it("校验失败时显示原因，不放进队列", async () => {
    mocks.previewQueuedTransactionSave.mockReturnValue({
      error: "请输入金额",
      ok: false,
    });
    const { view } = renderQueuedAction();
    let state: TransactionActionState | undefined;
    await act(async () => {
      state = await view.result.current.action(
        initialState,
        createFormData([]),
      );
    });
    expect(state?.error).toBe("请输入金额");
    expect(view.result.current.items).toEqual([]);
  });

  it("没有当前账本时退回直接保存", async () => {
    const { fallbackAction, view } = renderQueuedAction(undefined, null);
    const formData = createFormData([]);
    await act(async () => {
      await view.result.current.action(initialState, formData);
    });
    expect(fallbackAction).toHaveBeenCalledWith(initialState, formData);
    expect(mocks.previewQueuedTransactionSave).not.toHaveBeenCalled();
  });

  it("从搜索结果点进来时，保存后回到搜索结果（#1373）", async () => {
    const returnTo = "/transactions/search?q=%E5%8D%88%E9%A5%AD";
    const { view } = renderQueuedAction(undefined, ledgerId, null, returnTo);
    await act(async () => {
      await expect(
        view.result.current.action(initialState, createFormData([])),
      ).rejects.toThrow(`NEXT_REDIRECT:${returnTo}`);
    });
    expect(mocks.redirect).toHaveBeenCalledWith(returnTo, "push");
  });

  it("退回直接保存时把来源页带给服务端（#1373）", async () => {
    const { fallbackAction, view } = renderQueuedAction(
      undefined,
      null,
      null,
      "/transactions/search?q=x",
    );
    const formData = createFormData([]);
    await act(async () => {
      await view.result.current.action(initialState, formData);
    });
    expect(fallbackAction).toHaveBeenCalledWith(initialState, formData);
    expect(formData.get("returnTo")).toBe("/transactions/search?q=x");
  });
});
