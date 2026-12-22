import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  orderItemsByIds,
  replaceSubsetOrder,
  useOptimisticReorder,
} from "./useOptimisticReorder";

type Item = { id: string; name: string };
const items: Item[] = [
  { id: "a", name: "甲" },
  { id: "b", name: "乙" },
];
function setup() {
  let finish!: (state: { error?: string }) => void;
  const action = vi.fn(
    () =>
      new Promise<{ error?: string }>((resolve) => {
        finish = resolve;
      }),
  );
  const onError = vi.fn();
  const hook = renderHook(
    ({ source }) =>
      useOptimisticReorder({
        items: source,
        action,
        onError,
        fallbackMessage: "保存失败",
      }),
    { initialProps: { source: items } },
  );
  function submit(ids: string[]) {
    act(() =>
      hook.result.current.submitOrder(new FormData(), (source) =>
        orderItemsByIds(source, ids),
      ),
    );
  }
  return {
    ...hook,
    action,
    onError,
    submit,
    finish: (state: { error?: string }) => act(async () => finish(state)),
  };
}

describe("useOptimisticReorder", () => {
  it("并发刷新更新字段但保留待保存顺序，成功后接受后续服务端顺序", async () => {
    const hook = setup();
    hook.submit(["b", "a"]);
    hook.rerender({ source: [{ id: "a", name: "新展示名" }, items[1]] });
    expect(hook.result.current.orderedItems).toEqual([
      items[1],
      { id: "a", name: "新展示名" },
    ]);
    await hook.finish({});
    expect(hook.result.current.orderedItems.map((item) => item.id)).toEqual([
      "b",
      "a",
    ]);
    const refreshed = [...items];
    hook.rerender({ source: refreshed });
    expect(hook.result.current.orderedItems).toBe(refreshed);
  });
  it("失败回滚到刷新后的列表，保留新增项与最新字段", async () => {
    const hook = setup();
    hook.submit(["b", "a"]);
    const refreshed = [{ id: "c", name: "丙" }, ...items];
    hook.rerender({ source: refreshed });
    expect(hook.result.current.orderedItems).toEqual([
      items[1],
      items[0],
      refreshed[0],
    ]);
    await hook.finish({ error: "集合已变化" });
    expect(hook.result.current.orderedItems).toBe(refreshed);
    expect(hook.onError).toHaveBeenCalledWith({ error: "集合已变化" });
  });
  it("保存中归档的条目不会被旧排序重新带回", async () => {
    const hook = setup();
    hook.submit(["b", "a"]);
    const refreshed = [items[0], { id: "c", name: "丙" }];
    hook.rerender({ source: refreshed });
    expect(hook.result.current.orderedItems).toEqual(refreshed);
    await hook.finish({ error: "集合已变化" });
    expect(hook.result.current.orderedItems).toBe(refreshed);
  });
  it("连续排序失败时恢复上次成功顺序", async () => {
    const hook = setup();
    hook.submit(["b", "a"]);
    await hook.finish({});
    hook.submit(["a", "b"]);
    await hook.finish({ error: "失败" });
    expect(hook.result.current.orderedItems.map((item) => item.id)).toEqual([
      "b",
      "a",
    ]);
  });
  it("同一次渲染内重复提交只执行一次", async () => {
    const hook = setup();
    act(() => {
      const submit = hook.result.current.submitOrder;
      submit(new FormData(), (source) => orderItemsByIds(source, ["b", "a"]));
      submit(new FormData(), (source) => source);
    });
    expect(hook.action).toHaveBeenCalledOnce();
    await hook.finish({});
  });
});

describe("useOptimisticReorder 换用其他写入", () => {
  it("options 指定的 action 与回调代替默认值", async () => {
    const defaultAction = vi.fn(async () => ({}));
    const defaultOnError = vi.fn();
    const moveAction = vi.fn(async () => ({ error: "移动失败" }));
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useOptimisticReorder({
        items,
        action: defaultAction,
        onError: defaultOnError,
        fallbackMessage: "保存失败",
      }),
    );

    await act(async () =>
      result.current.submitOrder(new FormData(), (source) => source, {
        action: moveAction,
        onError,
      }),
    );

    expect(moveAction).toHaveBeenCalledOnce();
    expect(defaultAction).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith({ error: "移动失败" });
    expect(defaultOnError).not.toHaveBeenCalled();
  });

  it("成功时调用 onSuccess，抛错时使用 options 的兜底文案", async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useOptimisticReorder({
        items,
        action: vi.fn(async () => ({})),
        onError,
        fallbackMessage: "保存失败",
      }),
    );

    await act(async () =>
      result.current.submitOrder(new FormData(), (source) => source, {
        onSuccess,
      }),
    );
    expect(onSuccess).toHaveBeenCalledOnce();

    await act(async () =>
      result.current.submitOrder(new FormData(), (source) => source, {
        action: vi.fn(async () => {
          throw new Error("网络错误");
        }),
        fallbackMessage: "移动失败",
      }),
    );
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ error: "移动失败" }),
    );
  });
});

describe("orderItemsByIds", () => {
  it("按指定顺序排列现有项，新增项保持相对顺序追加且不修改源数组", () => {
    const added = [
      { id: "c", name: "丙" },
      { id: "d", name: "丁" },
    ];
    const source = [added[0], ...items, added[1]];
    expect(orderItemsByIds(source, ["missing", "b", "a"])).toEqual([
      items[1],
      items[0],
      ...added,
    ]);
    expect(source).toEqual([added[0], ...items, added[1]]);
  });
});

describe("replaceSubsetOrder", () => {
  it("只按新顺序填回部分项目原来的位置，其他项目不动", () => {
    expect(replaceSubsetOrder(["a", "b", "c", "d", "e"], ["d", "b"])).toEqual([
      "a",
      "d",
      "c",
      "b",
      "e",
    ]);
  });

  it("部分项目顺序不变时结果与原顺序相同", () => {
    expect(replaceSubsetOrder(["a", "b", "c"], ["a", "c"])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
