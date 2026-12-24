import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { swipePointer as pointer, swipeRow as swipe } from "@/test/swipeRow";

import { SwipeActionRow, type SwipeAction } from "./SwipeActionRow";

// 默认不在转场 Provider 内（null）；圆形展开的用例里换成桩函数。
const transition = vi.hoisted(() => ({
  start: null as null | ReturnType<typeof vi.fn>,
}));
vi.mock(
  "providers/NavigationTransitionProvider/NavigationTransitionProvider",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useNavigationTransition: () => transition.start,
  }),
);

function renderRow(actions: SwipeAction[], onRowClick = vi.fn()) {
  render(
    <SwipeActionRow actions={actions}>
      <button onClick={onRowClick} type="button">
        7-Eleven
      </button>
    </SwipeActionRow>,
  );
  return { onRowClick, row: screen.getByRole("button", { name: "7-Eleven" }) };
}

function deleteAction(onClick = vi.fn()): SwipeAction {
  return { key: "delete", label: "删除", onClick, tone: "delete" };
}

describe("SwipeActionRow", () => {
  it("没有操作时只显示内容", () => {
    renderRow([]);
    expect(screen.queryByText("删除")).not.toBeInTheDocument();
  });

  it("收着时按钮对读屏隐藏", () => {
    renderRow([deleteAction()]);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("左滑超过一半后打开，点按钮先收回再执行", () => {
    const onDelete = vi.fn();
    const { row } = renderRow([deleteAction(onDelete)]);
    swipe(row, 300, 200);
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("左滑不到一半就收回", () => {
    const { row } = renderRow([deleteAction()]);
    swipe(row, 300, 270);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("左滑松手后的点击不进入行，开着时点行只收回", async () => {
    const { onRowClick, row } = renderRow([deleteAction()]);
    swipe(row, 300, 200);
    // 松手后紧接着的那次点击（鼠标拖完会有）：不进入，也不收回。
    fireEvent.click(row);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(row);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
    fireEvent.click(row);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("竖着滑或从屏幕左缘开始都不打开", () => {
    const { row } = renderRow([deleteAction()]);
    fireEvent.pointerDown(row, { ...pointer, clientX: 300, clientY: 100 });
    fireEvent.pointerMove(row, { ...pointer, clientX: 280, clientY: 160 });
    fireEvent.pointerUp(row, { ...pointer, clientX: 280, clientY: 160 });
    swipe(row, 10, -100);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("打开后在别处按下就收回", () => {
    const { row } = renderRow([deleteAction()]);
    swipe(row, 300, 200);
    fireEvent.pointerDown(document.body, pointer);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("打开后页面滚动就收回", () => {
    const { row } = renderRow([deleteAction()]);
    swipe(row, 300, 200);
    fireEvent.scroll(document);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("同一时间只开一行", () => {
    render(
      <>
        <SwipeActionRow actions={[deleteAction()]}>
          <div>行一</div>
        </SwipeActionRow>
        <SwipeActionRow actions={[deleteAction()]}>
          <div>行二</div>
        </SwipeActionRow>
      </>,
    );
    swipe(screen.getByText("行一"), 300, 200);
    swipe(screen.getByText("行二"), 300, 200);
    expect(screen.getAllByRole("button", { name: "删除" })).toHaveLength(1);
  });

  it("从拖动把手开始的手势不左滑", () => {
    render(
      <SwipeActionRow actions={[deleteAction()]}>
        <button data-swipe-ignore="" type="button">
          拖动
        </button>
      </SwipeActionRow>,
    );
    swipe(screen.getByRole("button", { name: "拖动" }), 300, 150);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
  });

  it("带 reveal 的链接操作从按钮中心圆形展开新页面（#1383）", () => {
    transition.start = vi.fn(() => true);
    try {
      const { row } = renderRow([
        {
          key: "copy",
          label: "复制",
          href: "/transactions/new?copyFrom=r1",
          reveal: true,
          tone: "neutral",
        },
      ]);
      swipe(row, 300, 200);
      const copy = screen.getByRole("link", { name: "复制" });
      copy.getBoundingClientRect = () =>
        ({ height: 60, left: 300, top: 400, width: 72 }) as DOMRect;

      expect(fireEvent.click(copy)).toBe(false);
      expect(transition.start).toHaveBeenCalledWith(
        "/transactions/new?copyFrom=r1",
        "expand",
        { x: 336, y: 430 },
      );
    } finally {
      transition.start = null;
    }
  });
});
