import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import {
  NavigationFeedbackLink,
  navigationFeedbackLinkSx,
} from "./NavigationFeedbackLink";

const status = vi.hoisted(() => ({ pending: false }));
vi.mock("next/link", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/link")>()),
  useLinkStatus: () => status,
}));

const { touchDelay, release, moveThreshold } =
  designTokens.motion.navigationTap;

function renderLink() {
  const createLink = () => (
    <NavigationFeedbackLink href="/accounts">账户管理</NavigationFeedbackLink>
  );
  const view = render(createLink());
  return {
    link: screen.getByRole("link", { name: "账户管理" }),
    refresh: () => view.rerender(createLink()),
  };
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
  status.pending = false;
  vi.useFakeTimers();
});

afterEach(() => vi.useRealTimers());

describe("NavigationFeedbackLink", () => {
  it("点击后保持本地高亮，导航中继续保留直到 pending 结束", () => {
    const { link, refresh } = renderLink();
    touch(link, "down");
    touch(link, "up");
    expect(link).toHaveAttribute("data-navigation-pressed", "true");

    status.pending = true;
    refresh();
    act(() => vi.advanceTimersByTime(release));
    expect(link).not.toHaveAttribute("data-navigation-pressed");
    expect(
      link.querySelector('[data-navigation-pending="true"]'),
    ).not.toBeNull();

    status.pending = false;
    refresh();
    expect(link.querySelector('[data-navigation-pending="true"]')).toBeNull();
  });

  it("守卫在捕获阶段取消跳转时，点击反馈自动恢复", () => {
    const { link } = renderLink();
    const block = vi.fn((event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
    });
    document.addEventListener("click", block, { capture: true, once: true });
    touch(link, "down");
    touch(link, "up");
    fireEvent.click(link, { detail: 1 });
    expect(block).toHaveBeenCalledOnce();
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    act(() => vi.advanceTimersByTime(release));
    expect(link).not.toHaveAttribute("data-navigation-pressed");
    expect(link.querySelector('[data-navigation-pending="true"]')).toBeNull();
  });

  it("触屏滑动超过阈值时不高亮", () => {
    const { link } = renderLink();
    touch(link, "down");
    touch(link, "move", moveThreshold + 1);
    act(() => vi.advanceTimersByTime(touchDelay));
    touch(link, "up", moveThreshold + 1);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("长按出现反馈后开始移动时取消高亮", () => {
    const { link } = renderLink();
    touch(link, "down");
    act(() => vi.advanceTimersByTime(touchDelay));
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    touch(link, "move", moveThreshold + 1);
    expect(link).not.toHaveAttribute("data-navigation-pressed");
  });

  it("禁用波纹后仍保留键盘焦点轮廓", () => {
    const { link } = renderLink();
    act(() => link.focus());
    expect(link).toHaveFocus();
    expect(link.querySelector(".MuiTouchRipple-root")).toBeNull();
    expect(
      navigationFeedbackLinkSx["&:focus-visible, &.Mui-focusVisible"].outline,
    ).toContain("2px solid");
  });
});
