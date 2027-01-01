import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "@/test/ConfirmDialogTestProviders";

import {
  toTransactionBatchDeleteFeedback,
  useTransactionBatchDelete,
} from "./useTransactionBatchDelete";

const noneSkipped = {
  accountArchived: 0,
  forbidden: 0,
  linked: 0,
  notFound: 0,
};

function wrapper({ children }: { children: ReactNode }) {
  return <ConfirmDialogTestProviders>{children}</ConfirmDialogTestProviders>;
}

describe("toTransactionBatchDeleteFeedback", () => {
  it("全部删除时只说删了几笔", () => {
    expect(
      toTransactionBatchDeleteFeedback({
        deletedCount: 3,
        removedIds: ["a", "b", "c"],
        skipped: noneSkipped,
      }),
    ).toEqual({ description: null, title: "已删除 3 笔" });
  });

  it("没删的按原因各一句", () => {
    expect(
      toTransactionBatchDeleteFeedback({
        deletedCount: 0,
        removedIds: [],
        skipped: { accountArchived: 1, forbidden: 2, linked: 3, notFound: 0 },
      }),
    ).toEqual({
      description:
        "3 笔有退款或报销关联，没有删除；1 笔的账户已删除，没有删除；2 笔是别人记的，没有删除",
      title: "没有删除任何记录",
    });
  });

  it("之前已经被删除的记录算作删掉了", () => {
    expect(
      toTransactionBatchDeleteFeedback({
        deletedCount: 1,
        removedIds: ["a", "b"],
        skipped: { ...noneSkipped, notFound: 1 },
      }),
    ).toEqual({ description: null, title: "已删除 2 笔" });
  });
});

describe("useTransactionBatchDelete", () => {
  function selectTwo(result: {
    current: ReturnType<typeof useTransactionBatchDelete>;
  }) {
    // 只有显示出来的行才能选：模拟两行登记。
    act(() => {
      result.current.selection.register("a");
      result.current.selection.register("b");
    });
    act(() => result.current.selection.enter("a"));
    act(() => result.current.selection.toggle("b"));
  }

  it("确认后删除所选记录，退出多选并通知页面刷新", async () => {
    const deleteAction = vi.fn().mockResolvedValue({
      summary: {
        deletedCount: 2,
        removedIds: ["a", "b"],
        skipped: noneSkipped,
      },
    });
    const onDeleted = vi.fn();
    const { result } = renderHook(
      () => useTransactionBatchDelete({ deleteAction, onDeleted }),
      { wrapper },
    );
    selectTwo(result);

    act(() => void result.current.requestDelete());
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(deleteAction).toHaveBeenCalledWith(["a", "b"]);
    // 退出多选与结果提示是异步提交的状态更新，onDeleted 同步先被调用，要等渲染完成再断言。
    await waitFor(() => {
      expect(result.current.selection.active).toBe(false);
      expect(result.current.feedback?.title).toBe("已删除 2 笔");
    });
    expect([...result.current.removedIds]).toEqual(["a", "b"]);
  });

  it("删除失败时留在确认弹窗显示错误，仍在多选中", async () => {
    const deleteAction = vi
      .fn()
      .mockResolvedValue({ error: "交易删除失败，请稍后重试。" });
    const onDeleted = vi.fn();
    const { result } = renderHook(
      () => useTransactionBatchDelete({ deleteAction, onDeleted }),
      { wrapper },
    );
    selectTwo(result);

    act(() => void result.current.requestDelete());
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));

    expect(
      await screen.findByText("交易删除失败，请稍后重试。"),
    ).toBeInTheDocument();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.selection.active).toBe(true);
  });

  it("一笔都没删掉时不刷新列表", async () => {
    const deleteAction = vi.fn().mockResolvedValue({
      summary: {
        deletedCount: 0,
        removedIds: [],
        skipped: { ...noneSkipped, linked: 2 },
      },
    });
    const onDeleted = vi.fn();
    const { result } = renderHook(
      () => useTransactionBatchDelete({ deleteAction, onDeleted }),
      { wrapper },
    );
    selectTwo(result);

    act(() => void result.current.requestDelete());
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));

    await waitFor(() =>
      expect(result.current.feedback?.title).toBe("没有删除任何记录"),
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });

  describe("左滑删除一笔", () => {
    it("确认后只删这一笔，删掉时提示删除成功", async () => {
      const deleteAction = vi.fn().mockResolvedValue({
        summary: { deletedCount: 1, removedIds: ["a"], skipped: noneSkipped },
      });
      const onDeleted = vi.fn();
      const { result } = renderHook(
        () => useTransactionBatchDelete({ deleteAction, onDeleted }),
        { wrapper },
      );

      act(() => void result.current.requestDeleteOne("a"));
      expect(await screen.findByText("删除 1 笔记录？")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "删除" }));

      await waitFor(() => expect(onDeleted).toHaveBeenCalled());
      expect(deleteAction).toHaveBeenCalledWith(["a"]);
      // onDeleted 与提示的状态更新不在同一次提交里，等提示出现再断言。
      await waitFor(() =>
        expect(result.current.feedback).toEqual({
          description: null,
          title: "删除成功",
        }),
      );
    });

    it("之前已经被删除时也提示删除成功，并马上从列表拿掉", async () => {
      const deleteAction = vi.fn().mockResolvedValue({
        summary: {
          deletedCount: 0,
          removedIds: ["a"],
          skipped: { ...noneSkipped, notFound: 1 },
        },
      });
      const onDeleted = vi.fn();
      const { result } = renderHook(
        () => useTransactionBatchDelete({ deleteAction, onDeleted }),
        { wrapper },
      );

      act(() => void result.current.requestDeleteOne("a"));
      fireEvent.click(await screen.findByRole("button", { name: "删除" }));

      await waitFor(() =>
        expect(result.current.feedback).toEqual({
          description: null,
          title: "删除成功",
        }),
      );
      expect(result.current.removedIds.has("a")).toBe(true);
      expect(onDeleted).toHaveBeenCalled();
    });

    it("没删掉时说明原因", async () => {
      const deleteAction = vi.fn().mockResolvedValue({
        summary: {
          deletedCount: 0,
          removedIds: [],
          skipped: { ...noneSkipped, linked: 1 },
        },
      });
      const { result } = renderHook(
        () => useTransactionBatchDelete({ deleteAction, onDeleted: vi.fn() }),
        { wrapper },
      );

      act(() => void result.current.requestDeleteOne("a"));
      fireEvent.click(await screen.findByRole("button", { name: "删除" }));

      await waitFor(() =>
        expect(result.current.feedback).toEqual({
          description: "1 笔有退款或报销关联，没有删除",
          title: "没有删除任何记录",
        }),
      );
    });
  });
});
