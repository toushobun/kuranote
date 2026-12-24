import { cleanup, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { coverBottomNavigationAttribute } from "organisms/navigation/bottomNavigationLayout";
import {
  pageBackgroundAttribute,
  transactionEntryPageBackground,
} from "templates/layout/pageBackground";
import { theme } from "theme/theme";

import TransactionsNewLoadingPage from "./loading";

afterEach(() => {
  cleanup();
});

describe("TransactionsNewLoadingPage", () => {
  it("显示从商家记账的空小票骨架，不含商家列表和进度条", () => {
    render(<TransactionsNewLoadingPage />);
    const status = screen.getByRole("status", { name: "页面数据加载中" });

    expect(
      within(status).getByRole("heading", { name: "从商家记账" }),
    ).toBeInTheDocument();
    expect(within(status).queryByRole("list")).not.toBeInTheDocument();
    expect(within(status).queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("遮罩不使用淡入动画，开头不透出底部导航", () => {
    render(<TransactionsNewLoadingPage />);
    const backdrop = screen.getByRole("status", {
      name: "页面数据加载中",
    }).parentElement!;

    expect(backdrop).toHaveClass("MuiBackdrop-root");
    expect(backdrop.style.opacity).toBe("1");
    expect(backdrop.style.transition).not.toMatch(/opacity [1-9]/);
  });

  it("服务端渲染的第一帧就输出盖住底部导航的全屏层，且不淡入", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<TransactionsNewLoadingPage />);
    const overlay = container.firstElementChild as HTMLElement;

    expect(overlay).toHaveClass("MuiBackdrop-root");
    expect(overlay).toHaveAttribute(coverBottomNavigationAttribute);
    expect(overlay).toHaveAttribute(
      pageBackgroundAttribute,
      transactionEntryPageBackground,
    );
    expect(overlay.style.opacity).toBe("1");
    expect(
      within(overlay).getByRole("status", { name: "页面数据加载中" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("手机宽度下遮罩与纸面都是真实全屏 Dialog 的不透明纸面色，状态栏一带不透出页面背景", () => {
    render(<TransactionsNewLoadingPage />);
    const paper = screen.getByRole("status", { name: "页面数据加载中" });
    const backdrop = paper.parentElement!;
    const paperColor = toRgb(theme.palette.background.paper);

    expect(getComputedStyle(paper).backgroundColor).toBe(paperColor);
    const mobileRules = findMediaRules(
      theme.breakpoints.down("sm").replace("@media ", ""),
    );
    const backdropClasses = [...backdrop.classList].map((name) => `.${name}`);
    expect(
      mobileRules.some(
        (rule) =>
          backdropClasses.includes(rule.selectorText) &&
          toRgb(rule.style.backgroundColor) === paperColor,
      ),
    ).toBe(true);
  });

  it("关闭与「切换方式」直接显示真实按钮，读取完成前不能点", () => {
    render(<TransactionsNewLoadingPage />);
    const heading = screen.getByRole("heading", { name: "从商家记账" });
    const close = heading.previousElementSibling?.querySelector("button");

    expect(close).toHaveAttribute("aria-label", "关闭记账");
    expect(close?.closest("[inert]")).not.toBeNull();
    expect(screen.getByText("切换方式").closest("[inert]")).not.toBeNull();
  });
});

function findMediaRules(condition: string) {
  return [...document.styleSheets].flatMap((sheet) =>
    [...sheet.cssRules].flatMap((rule) =>
      rule instanceof CSSMediaRule && rule.conditionText === condition
        ? [...rule.cssRules].filter(
            (inner): inner is CSSStyleRule => inner instanceof CSSStyleRule,
          )
        : [],
    ),
  );
}

function toRgb(color: string) {
  const probe = document.createElement("div");
  probe.style.backgroundColor = color;
  return probe.style.backgroundColor;
}
