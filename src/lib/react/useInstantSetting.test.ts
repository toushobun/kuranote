import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ActionState } from "types/actions";

import { useInstantSetting } from "./useInstantSetting";

function deferred() {
  let resolve!: (state: ActionState) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<ActionState>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, reject, resolve };
}

function renderSetting(submit: (value: string) => Promise<ActionState>) {
  return renderHook(() => {
    const [value, setValue] = useState("a");
    const setting = useInstantSetting({
      apply: setValue,
      failureMessage: "保存失败了",
      submit,
      value,
    });
    return { setting, value };
  });
}

describe("useInstantSetting", () => {
  it("先显示新值并记录处理中的控件，保存完成后结束", async () => {
    const saving = deferred();
    const submit = vi.fn(() => saving.promise);
    const { result } = renderSetting(submit);

    let run!: Promise<void>;
    act(() => {
      run = result.current.setting.change("b", "option-b");
    });
    expect(result.current.value).toBe("b");
    expect(result.current.setting.pending).toBe(true);
    expect(result.current.setting.pendingTarget).toBe("option-b");
    expect(submit).toHaveBeenCalledWith("b");

    await act(async () => {
      saving.resolve({});
      await run;
    });
    expect(result.current.value).toBe("b");
    expect(result.current.setting.pendingTarget).toBeNull();
    expect(result.current.setting.failure).toEqual({});
  });

  it("保存中忽略再次点击，点当前值也不提交", async () => {
    const saving = deferred();
    const submit = vi.fn(() => saving.promise);
    const { result } = renderSetting(submit);

    act(() => {
      void result.current.setting.change("a", "option-a");
    });
    expect(submit).not.toHaveBeenCalled();

    let run!: Promise<void>;
    act(() => {
      run = result.current.setting.change("b", "option-b");
    });
    act(() => {
      void result.current.setting.change("c", "option-c");
    });
    expect(submit).toHaveBeenCalledOnce();
    expect(result.current.value).toBe("b");

    await act(async () => {
      saving.resolve({});
      await run;
    });
  });

  it("返回错误时撤回原值并给出失败状态", async () => {
    const { result } = renderSetting(async () => ({ error: "服务端错误" }));

    await act(async () => {
      await result.current.setting.change("b", "option-b");
    });
    expect(result.current.value).toBe("a");
    expect(result.current.setting.failure.error).toBe("服务端错误");
    expect(result.current.setting.failure.errorKey).toEqual(expect.any(String));
  });

  it("Server Action 抛出时撤回原值并显示安全文案", async () => {
    const { result } = renderSetting(async () => {
      throw new Error("network");
    });

    await act(async () => {
      await result.current.setting.change("b", "option-b");
    });
    expect(result.current.value).toBe("a");
    expect(result.current.setting.failure.error).toBe("保存失败了");
    expect(result.current.setting.pending).toBe(false);
  });
});
