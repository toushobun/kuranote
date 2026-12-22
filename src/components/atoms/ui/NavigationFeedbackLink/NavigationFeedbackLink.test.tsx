import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  NavigationFeedbackLink,
  navigationFeedbackLinkSx,
} from "./NavigationFeedbackLink";

function renderLink(href = "/accounts") {
  render(<NavigationFeedbackLink href={href}>账户管理</NavigationFeedbackLink>);
  return screen.getByRole("link", { name: "账户管理" });
}

describe("NavigationFeedbackLink", () => {
  it("渲染为指向目标页的链接", () => {
    expect(renderLink()).toHaveAttribute("href", "/accounts");
  });

  it("按下时不在点击框上画高亮背景或波纹", () => {
    const link = renderLink();
    fireEvent.pointerDown(link, { button: 0, pointerType: "touch" });
    fireEvent.click(link);
    expect(link.querySelector(".MuiTouchRipple-root")).toBeNull();
    expect(navigationFeedbackLinkSx).not.toHaveProperty(
      '&[data-navigation-pressed="true"]',
    );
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
