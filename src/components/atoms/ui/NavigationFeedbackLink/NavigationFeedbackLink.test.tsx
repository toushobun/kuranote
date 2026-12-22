import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { designTokens } from "theme/theme";

import {
  NavigationFeedbackLink,
  navigationFeedbackLinkSx,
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

  it("按下立刻变淡，样式只改透明度、不画背景块或波纹", () => {
    const link = renderLink();
    pointer(link, "down");
    expect(link).toHaveAttribute("data-navigation-pressed", "true");
    expect(link.querySelector(".MuiTouchRipple-root")).toBeNull();
    expect(
      navigationFeedbackLinkSx['&[data-navigation-pressed="true"]'],
    ).toEqual({
      opacity: designTokens.opacity.navigationPressed,
      transition: "none",
    });
  });

  it("正常点击后保持变淡，直到页面被替换", () => {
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

  it("点击当前页面或修饰键点击时不保持变淡", () => {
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
