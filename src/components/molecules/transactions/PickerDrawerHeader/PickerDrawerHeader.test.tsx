import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PickerDrawerHeader } from "./PickerDrawerHeader";

describe("PickerDrawerHeader", () => {
  it("没有设置时仅显示标题和关闭", () => {
    const onClose = vi.fn();
    render(
      <PickerDrawerHeader
        title="选择商家"
        closeLabel="关闭"
        onClose={onClose}
        handleTestId="drawer-handle"
      />,
    );
    expect(screen.getByTestId("drawer-handle")).toHaveAttribute(
      "data-bottom-sheet-drag-header",
    );
    expect(
      screen.getByRole("heading", { name: "选择商家" }).parentElement,
    ).toHaveAttribute("data-bottom-sheet-drag-header");
    expect(screen.queryByRole("button", { name: "设置" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("显示提供的菜单项和每行 3～6 个滑杆", () => {
    const change = vi.fn();
    const add = vi.fn();
    render(
      <PickerDrawerHeader
        title="选择商家"
        closeLabel="关闭"
        onClose={vi.fn()}
        settings={{
          columns: 4,
          onColumnsChange: change,
          actions: [{ label: "新增商家", icon: null, onClick: add }],
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.queryByRole("menuitem", { name: "从预设添加" })).toBeNull();
    const slider = screen.getByRole("slider", { name: "每行显示" });
    expect(slider).toHaveAttribute("aria-valuemin", "3");
    expect(slider).toHaveAttribute("aria-valuemax", "6");
    expect(screen.queryByRole("slider", { name: "常用商家显示" })).toBeNull();
    fireEvent.keyDown(slider, { key: "End" });
    expect(change).toHaveBeenCalledWith(6);
    fireEvent.click(screen.getByRole("menuitem", { name: "新增商家" }));
    expect(add).toHaveBeenCalledOnce();
  });

  it("传入常用显示数量时显示 3～24 的滑杆，松手才保存", () => {
    const changeCount = vi.fn();
    render(
      <PickerDrawerHeader
        title="选择商家"
        closeLabel="关闭"
        onClose={vi.fn()}
        settings={{
          columns: 4,
          onColumnsChange: vi.fn(),
          frequentCount: {
            label: "常用商家显示",
            value: 8,
            onChange: changeCount,
          },
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    const slider = screen.getByRole("slider", { name: "常用商家显示" });
    expect(slider).toHaveAttribute("aria-valuemin", "3");
    expect(slider).toHaveAttribute("aria-valuemax", "24");
    expect(screen.getByText("8 个")).toBeInTheDocument();
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(changeCount).toHaveBeenCalledWith(9);
  });

  it("手指一碰到菜单外就关闭菜单，不依赖 click / pointerup", async () => {
    render(
      <PickerDrawerHeader
        title="选择商家"
        closeLabel="关闭"
        onClose={vi.fn()}
        settings={{ columns: 4, onColumnsChange: vi.fn() }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    const backdrop = document.querySelector(".MuiMenu-root .MuiBackdrop-root");
    expect(backdrop).not.toBeNull();
    fireEvent.pointerDown(backdrop!);
    // 退出动画期间也不再挡住触摸，紧接着的滑动能滚动下面的列表
    const root = document.querySelector<HTMLElement>(".MuiMenu-root");
    expect(getComputedStyle(root!).pointerEvents).toBe("none");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
});
