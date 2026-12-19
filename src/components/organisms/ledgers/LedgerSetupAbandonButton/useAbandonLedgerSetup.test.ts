import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ledgerSetupWriteErrorMessages } from "internal/ledger";
import type { ConfirmDialogOptions } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type { LedgerSetupAbandonAction } from "types/ledgers";
import { useAbandonLedgerSetup } from "./useAbandonLedgerSetup";

// 模拟确认弹窗：点确认后执行 action，返回错误文案时留在弹窗（确认结果为 false）。
const failures = vi.hoisted(() => [] as (string | null | undefined)[]);
const confirm = vi.hoisted(() =>
  vi.fn(async (options: ConfirmDialogOptions) => {
    const failure = await options.action?.();
    failures.push(failure);
    return !failure;
  }),
);
vi.mock("providers/ConfirmDialogProvider/ConfirmDialogProvider", () => ({
  useConfirmDialog: () => confirm,
}));
function setup(action: LedgerSetupAbandonAction = vi.fn(async () => ({}))) {
  const onSuccess = vi.fn();
  const hook = renderHook(() =>
    useAbandonLedgerSetup({
      action,
      ledgerId: "ledger",
      ledgerName: "我们家",
      onSuccess,
    }),
  );
  return { ...hook, action, onSuccess };
}
beforeEach(() => {
  confirm.mockClear();
  failures.length = 0;
});
describe("useAbandonLedgerSetup", () => {
  it("危险二次确认后在弹窗内调用 action 并通知成功", async () => {
    const { result, action, onSuccess } = setup();
    await act(() => result.current.abandon());
    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "放弃创建「我们家」？",
        tone: "delete",
        confirmColor: "error",
        pendingLabel: "放弃中…",
      }),
    );
    expect(action).toHaveBeenCalledWith({ ledgerId: "ledger" });
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(result.current.pending).toBe(false);
  });
  it("取消时不提交", async () => {
    confirm.mockResolvedValueOnce(false);
    const { result, action, onSuccess } = setup();
    await act(() => result.current.abandon());
    expect(action).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(result.current.pending).toBe(false);
  });
  it("处理中通知外层，结束后解除", async () => {
    let finish!: () => void;
    const { result } = setup(
      () =>
        new Promise((done) => {
          finish = () => done({});
        }),
    );
    let operation!: Promise<void>;
    act(() => {
      operation = result.current.abandon();
    });
    await vi.waitFor(() => expect(result.current.pending).toBe(true));
    await act(async () => {
      finish();
      await operation;
    });
    expect(result.current.pending).toBe(false);
  });
  it("失败时把服务端文案交给确认弹窗显示，不通知成功", async () => {
    const { result, onSuccess } = setup(async () => ({
      error: "安全错误",
      errorKey: "first",
    }));
    await act(() => result.current.abandon());
    expect(failures).toEqual(["安全错误"]);
    expect(onSuccess).not.toHaveBeenCalled();
  });
  it("网络异常时确认弹窗显示模块安全文案", async () => {
    const { result } = setup(async () => {
      throw new Error("private");
    });
    await act(() => result.current.abandon());
    expect(failures).toEqual([ledgerSetupWriteErrorMessages.abandonFailed]);
    expect(result.current.pending).toBe(false);
  });
});
