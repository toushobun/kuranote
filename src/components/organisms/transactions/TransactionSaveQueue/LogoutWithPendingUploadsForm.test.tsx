import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  clear: vi.fn(async () => undefined),
  items: [] as { appliedRecordId: string | null }[],
}));

vi.mock("./TransactionSaveQueueProvider", () => ({
  useTransactionSaveQueue: () => ({
    ledgerId: "ledger-1",
    queue: { clear: mocks.clear },
  }),
  useTransactionSaveQueueItems: () => mocks.items,
}));

import { pageCacheStore } from "lib/pageCache/pageCacheStore";

import { LogoutWithPendingUploadsForm } from "./LogoutWithPendingUploadsForm";

function renderForm() {
  const action = vi.fn(async () => undefined);
  render(
    <LogoutWithPendingUploadsForm action={action} confirmLabel="退出登录">
      <button type="submit">退出登录</button>
    </LogoutWithPendingUploadsForm>,
  );
  return action;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.items = [];
});

afterEach(() => {
  cleanup();
});

describe("LogoutWithPendingUploadsForm", () => {
  it("没有待上传的记录时清空本机队列后直接退出", async () => {
    await pageCacheStore.write("u:l", "u:l|dashboard|", { total: 1 });
    const action = renderForm();
    await userEvent.click(screen.getByRole("button", { name: "退出登录" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(mocks.clear).toHaveBeenCalledOnce();
    // 页面本地缓存也一起清掉（#1171）。
    expect(pageCacheStore.read("u:l|dashboard|")).toBeUndefined();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("还有没上传的记录时先确认，取消就不退出", async () => {
    mocks.items = [{ appliedRecordId: null }, { appliedRecordId: "record-1" }];
    const action = renderForm();
    await userEvent.click(screen.getByRole("button", { name: "退出登录" }));

    const dialog = screen.getByRole("dialog", { name: "还有记录没上传" });
    expect(
      within(dialog).getByText(
        "还有 1 笔记录没上传，退出登录后会从手机上删除。",
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(action).not.toHaveBeenCalled();
    expect(mocks.clear).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "退出登录" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "退出登录",
      }),
    );
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(mocks.clear).toHaveBeenCalledOnce();
  });
});
