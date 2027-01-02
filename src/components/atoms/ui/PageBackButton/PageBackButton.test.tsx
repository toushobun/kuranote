import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { hasUseClientDirective } from "test/clientBoundary";
import {
  closeEmbeddedPageMessageType,
  embeddedPageAttribute,
} from "utils/embeddedPage";

import { PageBackButton } from "./PageBackButton";

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute(embeddedPageAttribute);
  vi.restoreAllMocks();
});

describe("PageBackButton", () => {
  it("默认用 40px 圆形点击范围的图标按钮渲染可访问的返回链接", () => {
    render(<PageBackButton aria-label="返回设置" href="/settings" />);

    const link = screen.getByRole("link", { name: "返回设置" });
    expect(link).toHaveAttribute("href", "/settings");
    expect(link.querySelector("svg")).toBeInTheDocument();
    expect(getComputedStyle(link).width).toBe("40px");
    expect(getComputedStyle(link).height).toBe("40px");
    expect(getComputedStyle(link).borderRadius).toBe("50%");
    // 中性底色上不加白色圆底和阴影，只留图标（#269）。
    expect(getComputedStyle(link).boxShadow).toBe("");
  });

  it("plain 用无框箭头（新增 / 编辑记账页顶栏）", () => {
    render(
      <PageBackButton aria-label="关闭" href="/transactions" variant="plain" />,
    );

    const link = screen.getByRole("link", { name: "关闭" });
    expect(getComputedStyle(link).width).toBe("40px");
    expect(getComputedStyle(link).boxShadow).toBe("");
  });

  it("叠在记账页上时，回「我的」的返回键改为请求关闭叠层", () => {
    document.documentElement.setAttribute(embeddedPageAttribute, "");
    const post = vi.spyOn(window.parent, "postMessage");
    render(<PageBackButton aria-label="返回设置" href="/settings" />);

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    screen.getByRole("link", { name: "返回设置" }).dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(post).toHaveBeenCalledWith(
      { type: closeEmbeddedPageMessageType },
      window.location.origin,
    );
  });

  it("叠层里返回上一级管理页仍按链接跳转", () => {
    document.documentElement.setAttribute(embeddedPageAttribute, "");
    const post = vi.spyOn(window.parent, "postMessage");
    render(<PageBackButton aria-label="返回商家管理" href="/merchants" />);

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    screen.getByRole("link", { name: "返回商家管理" }).dispatchEvent(click);

    expect(click.defaultPrevented).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it("客户端组件可从服务端 loading 页面引用", () => {
    expect(
      hasUseClientDirective(
        "src/components/atoms/ui/PageBackButton/PageBackButton.tsx",
      ),
    ).toBe(true);
  });
});
