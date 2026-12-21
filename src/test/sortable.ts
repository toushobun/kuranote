import { act, fireEvent, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

// jsdom 没有布局；保留真实 dnd-kit 传感器，只提供列表项（data-sortable-id）
// 与放置区域（data-drop-id）的测量值。默认高 80，需要时可指定高度。
export function mockSortableRects(
  positions: Record<string, number | { height: number; top: number }>,
) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const position =
        positions[this.dataset.sortableId ?? this.dataset.dropId ?? ""] ?? 0;
      const { height, top } =
        typeof position === "number" ? { height: 80, top: position } : position;
      return {
        x: 0,
        y: top,
        left: 0,
        right: 320,
        top,
        bottom: top + height,
        width: 320,
        height,
        toJSON: () => ({}),
      };
    },
  );
}

export async function dragSortable(
  handle: HTMLElement,
  fromY: number,
  toY: number,
  pointerType = "mouse",
) {
  fireEvent.pointerDown(handle, {
    button: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType,
    clientX: 280,
    clientY: fromY,
  });
  fireEvent.pointerMove(document, {
    pointerId: 1,
    pointerType,
    clientX: 280,
    clientY: fromY + 6,
  });
  await waitFor(() =>
    expect(handle.closest("[data-sortable-id]")).toHaveAttribute(
      "data-dragging",
      "true",
    ),
  );
  fireEvent.pointerMove(document, {
    pointerId: 1,
    pointerType,
    clientX: 280,
    clientY: toY,
  });
}

async function finishSortable(dispatch: () => void) {
  await act(async () => {
    dispatch();
    // dnd-kit 的 detach 在 50ms 后才移除 document 上拦截 click 的监听器。
    // 等待完整清理，避免同一用例的后续点击或下一个用例被上一轮拖动拦截。
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

export function dropSortable() {
  return finishSortable(() => fireEvent.pointerUp(document, { pointerId: 1 }));
}

export function cancelSortable(cancel: "Escape" | "pointercancel") {
  return finishSortable(() => {
    if (cancel === "Escape")
      fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    else fireEvent.pointerCancel(document, { pointerId: 1 });
  });
}
