import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useActionConfirmDialog } from "./useActionConfirmDialog";

type State = { error?: string };

const idle: State = {};

function setup(initialState: State = idle) {
  const submit = vi.fn();
  const hook = renderHook(
    ({ pending, state }: { pending: boolean; state: State }) =>
      useActionConfirmDialog({ pending, state, submit }),
    { initialProps: { pending: false, state: initialState } },
  );
  return { ...hook, submit };
}

describe("useActionConfirmDialog", () => {
  it("打开后确认会提交，处理中不关闭也不能取消", () => {
    const { result, rerender, submit } = setup();

    act(() => result.current.show());
    expect(result.current.open).toBe(true);

    act(() => result.current.dialogProps.onConfirm());
    expect(submit).toHaveBeenCalledOnce();
    expect(result.current.dialogProps.pending).toBe(true);

    rerender({ pending: true, state: idle });
    act(() => result.current.dialogProps.onCancel());
    act(() => result.current.dialogProps.onConfirm());
    expect(result.current.open).toBe(true);
    expect(submit).toHaveBeenCalledOnce();
  });

  it("返回失败时留在弹窗显示错误，可重试；取消后关闭", () => {
    const { result, rerender, submit } = setup();

    act(() => result.current.show());
    act(() => result.current.dialogProps.onConfirm());
    rerender({ pending: true, state: idle });
    const failed = { error: "删除失败" };
    rerender({ pending: false, state: failed });

    expect(result.current.open).toBe(true);
    expect(result.current.dialogProps.pending).toBe(false);
    expect(result.current.dialogProps.error).toBe("删除失败");

    act(() => result.current.dialogProps.onConfirm());
    expect(submit).toHaveBeenCalledTimes(2);
    expect(result.current.dialogProps.error).toBeUndefined();
    expect(result.current.dialogProps.pending).toBe(true);

    rerender({ pending: false, state: { error: "删除失败" } });
    act(() => result.current.dialogProps.onCancel());
    expect(result.current.open).toBe(false);
  });

  it("返回成功后关闭弹窗", () => {
    const { result, rerender } = setup();

    act(() => result.current.show());
    act(() => result.current.dialogProps.onConfirm());
    rerender({ pending: true, state: idle });
    rerender({ pending: false, state: {} });

    expect(result.current.open).toBe(false);
  });

  it("成功后跳转回同一页面（不返回新状态）时，处理结束即关闭且不显示旧错误", () => {
    const stale = { error: "上次的错误" };
    const { result, rerender } = setup(stale);

    act(() => result.current.show());
    act(() => result.current.dialogProps.onConfirm());
    rerender({ pending: true, state: stale });
    expect(result.current.dialogProps.pending).toBe(true);
    rerender({ pending: false, state: stale });

    expect(result.current.open).toBe(false);
    expect(result.current.dialogProps.error).toBeUndefined();
  });

  it("重新打开时清除上次的失败", () => {
    const { result, rerender } = setup();

    act(() => result.current.show());
    act(() => result.current.dialogProps.onConfirm());
    rerender({ pending: false, state: { error: "删除失败" } });
    act(() => result.current.dialogProps.onCancel());
    act(() => result.current.show());

    expect(result.current.open).toBe(true);
    expect(result.current.dialogProps.error).toBeUndefined();
  });
});
