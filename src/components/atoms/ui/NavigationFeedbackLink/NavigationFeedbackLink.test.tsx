import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import {
  NavigationFeedbackLink,
  navigationFeedbackLinkSx,
} from "./NavigationFeedbackLink";

const { touchDelay, moveThreshold } = designTokens.motion.navigationTap;

function renderLink(href = "/accounts") {
  render(
    <NavigationFeedbackLink href={href}>账户管理</NavigationFeedbackLink>,
  );
  return screen.getByRole("link", { name: "账户管理" });
}

function touch(link: HTMLElement, type: "down" | "up" | "move", x = 0) {
  const event = new PointerEvent(`pointer${type}`, {
    bubbles: true,
    button: 0,
    pointerId: 1,
    pointerType: "touch",
    isPrimary: true,
    clientX: x,
  });
  fireEvent(link, event);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => vi.useRealTimers());

describe("NavigationFeedbackLink", () => {
  it("正常点击后一直保持高亮，不依赖导航 pending 或释放计时", () => {
    const link = renderLink();
    touch(link, "down");
    touch(link, "up");
    fireEvent.click(link, { detail: 1 });

    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    act(() => vi.advanceTimersByTime(1000));
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
  });

  it("守卫在捕获阶段取消并停止传播时，立即恢复高亮", () => {
    const link = renderLink();
    const block = vi.fn((event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
    });
    document.addEventListener("click", block, { capture: true, once: true });
    touch(link, "down");
    act(() => vi.advanceTimersByTime(touchDelay));
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    touch(link, "up");
    fireEvent.click(link, { detail: 1 });
    expect(block).toHaveBeenCalledOnce();
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("仅取消默认行为的点击也不会保持高亮", () => {
    const link = renderLink();
    document.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
      once: true,
    });
    fireEvent.click(link);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("点击当前页面时不保持高亮", () => {
    const link = renderLink(window.location.pathname + window.location.search);
    touch(link, "down");
    touch(link, "up");
    fireEvent.click(link, { detail: 1 });
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("修饰键点击不锁定当前页面高亮", () => {
    const link = renderLink();
    fireEvent.click(link, { ctrlKey: true });
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("键盘触发正常导航时也保持高亮", () => {
    const link = renderLink();
    fireEvent.click(link, { detail: 0 });
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
  });

  it("触屏滑动超过阈值时不高亮", () => {
    const link = renderLink();
    touch(link, "down");
    touch(link, "move", moveThreshold + 1);
    act(() => vi.advanceTimersByTime(touchDelay));
    touch(link, "up", moveThreshold + 1);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("抬手后没有点击时不保留高亮", () => {
    const link = renderLink();
    touch(link, "down");
    act(() => vi.advanceTimersByTime(touchDelay));
    touch(link, "up");
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("长按出现反馈后开始移动时取消高亮", () => {
    const link = renderLink();
    touch(link, "down");
    act(() => vi.advanceTimersByTime(touchDelay));
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    touch(link, "move", moveThreshold + 1);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("禁用波纹后仍保留键盘焦点轮廓", () => {
    const link = renderLink();
    act(() => link.focus());
    expect(link).toHaveFocus();
    expect(link.querySelector(".MuiTouchRipple-root")).toBeNull();
    expect(
      navigationFeedbackLinkSx["&:focus-visible, &.Mui-focusVisible"].outline,
    ).toContain("2px solid");
  });
});
