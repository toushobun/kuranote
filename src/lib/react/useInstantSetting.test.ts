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
  it("先显示新值并锁定，保存成功后提示保存成功", async () => {
    const saving = deferred();
    const submit = vi.fn(() => saving.promise);
    const { result } = renderSetting(submit);

    let run!: Promise<void>;
    act(() => {
      run = result.current.setting.change("b");
    });
    expect(result.current.value).toBe("b");
    expect(result.current.setting.pending).toBe(true);
    expect(submit).toHaveBeenCalledWith("b");

    await act(async () => {
      saving.resolve({});
      await run;
    });
    expect(result.current.value).toBe("b");
    expect(result.current.setting.pending).toBe(false);
    expect(result.current.setting.feedback).toEqual({
      kind: "success",
      title: "保存成功",
    });
  });

  it("保存中忽略再次点击，点当前值也不提交", async () => {
    const saving = deferred();
    const submit = vi.fn(() => saving.promise);
    const { result } = renderSetting(submit);

    act(() => {
      void result.current.setting.change("a");
    });
    expect(submit).not.toHaveBeenCalled();

    let run!: Promise<void>;
    act(() => {
      run = result.current.setting.change("b");
    });
    act(() => {
      void result.current.setting.change("c");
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
      await result.current.setting.change("b");
    });
    expect(result.current.value).toBe("a");
    expect(result.current.setting.feedback).toEqual({
      kind: "failure",
      message: "服务端错误",
      title: "保存失败",
    });
  });

  it("Server Action 抛出时撤回原值并显示安全文案", async () => {
    const { result } = renderSetting(async () => {
      throw new Error("network");
    });

    await act(async () => {
      await result.current.setting.change("b");
    });
    expect(result.current.value).toBe("a");
    expect(result.current.setting.feedback).toMatchObject({
      kind: "failure",
      message: "保存失败了",
    });
    expect(result.current.setting.pending).toBe(false);
  });
});
