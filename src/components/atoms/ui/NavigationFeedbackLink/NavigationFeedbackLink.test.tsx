import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import { rowPressColors } from "theme/actionHoverSx";

import {
  NavigationFeedbackLink,
  navigationFeedbackLinkSx,
  navigationPressBleedVar,
} from "./NavigationFeedbackLink";

const { pressMoveThreshold } = designTokens.motion.navigationPush;

function renderLink(href = "/accounts") {
  render(<NavigationFeedbackLink href={href}>账户管理</NavigationFeedbackLink>);
  return screen.getByRole("link", { name: "账户管理" });
}

function pointer(
  link: HTMLElement,
  type: "down" | "up" | "move" | "cancel",
  x = 0,
) {
  fireEvent(
    link,
    new PointerEvent(`pointer${type}`, {
      bubbles: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true,
      clientX: x,
    }),
  );
}

describe("NavigationFeedbackLink", () => {
  it("渲染为指向目标页的链接", () => {
    expect(renderLink()).toHaveAttribute("href", "/accounts");
  });

  it("按下立刻叠文字色状态层（与展开行同色），不用波纹", () => {
    const link = renderLink();
    pointer(link, "down");
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    expect(link.querySelector(".MuiTouchRipple-root")).toBeNull();
    expect(navigationFeedbackLinkSx["&::before"].backgroundColor).toBe(
      rowPressColors.pressed,
    );
    expect(
      navigationFeedbackLinkSx['&[data-navigation-pressed="true"]::before'],
    ).toEqual({ opacity: 1, transition: "none" });
  });

  it("按下颜色按列表容器的内边距向两侧延伸", () => {
    expect(navigationFeedbackLinkSx["&::before"].inset).toBe(
      `0 calc(-1 * var(${navigationPressBleedVar}, 0px))`,
    );
  });

  it("正常点击后保持按下颜色，直到页面被替换", () => {
    const link = renderLink();
    pointer(link, "down");
    pointer(link, "up");
    fireEvent.click(link);
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
  });

  it("滑动超过阈值或手势被取消时恢复", () => {
    const link = renderLink();
    pointer(link, "down");
    pointer(link, "move", pressMoveThreshold + 1);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
    pointer(link, "down");
    pointer(link, "cancel");
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("未保存守卫在捕获阶段拦下点击时恢复", () => {
    const link = renderLink();
    document.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true, once: true },
    );
    pointer(link, "down");
    pointer(link, "up");
    fireEvent.click(link);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("点击当前页面或修饰键点击时不保持按下颜色", () => {
    const link = renderLink(window.location.pathname + window.location.search);
    fireEvent.click(link);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
    fireEvent.click(link, { ctrlKey: true });
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("保留键盘焦点轮廓", () => {
    const link = renderLink();
    act(() => link.focus());
    expect(link).toHaveFocus();
    expect(
      navigationFeedbackLinkSx["&:focus-visible, &.Mui-focusVisible"].outline,
    ).toContain("2px solid");
  });
});

describe("NavigationFeedbackLink 长按（#1327）", () => {
  const { longPressDelay } = designTokens.motion.navigationPush;

  function renderLongPressLink(onLongPress: () => void) {
    render(
      <NavigationFeedbackLink href="/accounts" onLongPress={onLongPress}>
        账户管理
      </NavigationFeedbackLink>,
    );
    return screen.getByRole("link", { name: "账户管理" });
  }

  it("按住不动触发长按，之后的点击不跳转", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const link = renderLongPressLink(onLongPress);

    pointer(link, "down");
    act(() => vi.advanceTimersByTime(longPressDelay));
    pointer(link, "up");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    fireEvent(link, click);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(true);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
    vi.useRealTimers();
  });

  it("手指移动超过阈值（开始滚动）时不触发", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const link = renderLongPressLink(onLongPress);

    pointer(link, "down");
    pointer(link, "move", pressMoveThreshold + 1);
    act(() => vi.advanceTimersByTime(longPressDelay));

    expect(onLongPress).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("没按够时间就抬手是普通点击", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const link = renderLongPressLink(onLongPress);

    pointer(link, "down");
    act(() => vi.advanceTimersByTime(longPressDelay - 100));
    pointer(link, "up");
    act(() => vi.advanceTimersByTime(200));

    expect(onLongPress).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
