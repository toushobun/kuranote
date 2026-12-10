import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockSheetHeight, simulateSheetTouch } from "test/bottomSheetDrag";
import { BottomSheetDrawer } from "./BottomSheetDrawer";

function renderSheet(onClose = vi.fn(), onClick = vi.fn()) {
  render(
    <BottomSheetDrawer open onClose={onClose}>
      <div data-bottom-sheet-drag-header data-testid="header">
        标题
      </div>
      <div style={{ overflowY: "auto" }} data-testid="outer-scroll">
        <div style={{ overflowY: "auto" }} data-testid="inner-scroll">
          <button onClick={onClick}>操作</button>
          <input aria-label="备注" />
        </div>
      </div>
    </BottomSheetDrawer>,
  );
  const header = screen.getByTestId("header");
  const paper = mockSheetHeight(header);
  const backdrop = paper.parentElement!.querySelector<HTMLElement>(
    ".MuiBackdrop-root",
  )!;
  const button = screen.getByRole("button", { name: "操作" });
  return { header, paper, backdrop, button, onClose, onClick };
}

function drag(target: Element, distance: number, duration = 300) {
  simulateSheetTouch(target, "touchStart", 100, 0);
  simulateSheetTouch(target, "touchMove", 100 + distance, duration);
}

function release(target: Element, distance: number, time = 500) {
  simulateSheetTouch(target, "touchEnd", 100 + distance, time);
}

describe("BottomSheetDrawer", () => {
  it("拖动时抽屉和遮罩跟随，距离不足时回弹", () => {
    const { header, paper, backdrop, onClose } = renderSheet();
    drag(header, 40);
    expect(paper.style.transform).toBe("translateY(40px)");
    expect(paper.style.transition).toBe("none");
    expect(Number(backdrop.style.opacity)).toBeCloseTo(0.9);
    release(header, 40);
    expect(paper.style.transform).toBe("none");
    expect(backdrop.style.opacity).toBe("1");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("拖动超过阈值时从当前位置请求关闭，守卫拦下后回弹", async () => {
    const onClose = vi.fn();
    const { header, paper, backdrop } = renderSheet(onClose);
    onClose.mockImplementation(() => {
      expect(paper.style.transform).toBe("translateY(120px)");
    });
    drag(header, 120);
    release(header, 120);
    expect(onClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(paper.style.transform).toBe("none"));
    expect(backdrop.style.opacity).toBe("1");
  });

  it("距离不足但向下快速甩动时请求关闭", () => {
    const { header, onClose } = renderSheet();
    drag(header, 40, 40);
    release(header, 40, 50);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("向上拖动头部有阻力，松手不关闭", () => {
    const { header, paper, onClose } = renderSheet();
    drag(header, -100);
    expect(paper.style.transform).toMatch(/^translateY\(-2[0-3]\./);
    release(header, -100);
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("实际内层滚动容器未到顶时不接管，下拉顶部时才接管", () => {
    const { button, paper, onClose } = renderSheet();
    const inner = screen.getByTestId("inner-scroll");
    inner.scrollTop = 50;
    drag(button, 120);
    release(button, 120);
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();

    inner.scrollTop = 0;
    drag(button, 120);
    expect(paper.style.transform).toBe("translateY(120px)");
    release(button, 120);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("内容区上滑、按钮点击与输入框聚焦不触发关闭", () => {
    const { button, paper, onClick, onClose } = renderSheet();
    drag(button, -80);
    release(button, -80);
    expect(paper.style.transform).toBe("none");

    drag(button, 3);
    release(button, 3);
    fireEvent.click(button, { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();

    const input = screen.getByRole("textbox");
    drag(input, 120);
    release(input, 120);
    input.focus();
    expect(input).toHaveFocus();
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();
  });
});
