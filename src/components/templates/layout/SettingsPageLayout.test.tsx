import Button from "@mui/material/Button";
import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  neutralPageBackground,
  neutralPageSurfaceColors,
} from "theme/neutralPageSurface";

import { SettingsPageLayout } from "./SettingsPageLayout";

afterEach(() => {
  cleanup();
});

describe("SettingsPageLayout", () => {
  it("显示标题与内容", () => {
    const { container } = render(
      <SettingsPageLayout title="账户管理">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    expect(
      within(container).getByRole("heading", { name: "账户管理" }),
    ).toBeInTheDocument();
    expect(within(container).getByText("页面内容")).toBeInTheDocument();
  });

  it("传入 back 时显示指向返回地址的返回链接", () => {
    const { container } = render(
      <SettingsPageLayout
        back={{ href: "/settings", label: "返回设置" }}
        title="账户管理"
      >
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    expect(
      within(container).getByRole("link", { name: "返回设置" }),
    ).toHaveAttribute("href", "/settings");
  });

  it("未传入 back 时不显示返回链接", () => {
    const { container } = render(
      <SettingsPageLayout title="我的">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    expect(within(container).queryByRole("link")).not.toBeInTheDocument();
  });

  it("显示头部操作区域", () => {
    const { container } = render(
      <SettingsPageLayout action={<Button>新增账户</Button>} title="账户管理">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    expect(
      within(container).getByRole("button", { name: "新增账户" }),
    ).toBeInTheDocument();
  });

  it("用中性浅灰底和白色卡片覆盖主题底色（#269）", () => {
    const { container } = render(
      <SettingsPageLayout title="账户管理">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    const surface = container.querySelector('[data-page-surface="neutral"]');
    expect(surface).not.toBeNull();
    const style = getComputedStyle(surface as Element);
    // 固定顶栏按 background-image 铺底，纯色会变透明，所以底色写成单色渐变。
    expect(
      style.getPropertyValue("--user-theme-page-bg").replaceAll(" ", ""),
    ).toBe(neutralPageBackground.replaceAll(" ", ""));
    expect(style.getPropertyValue("--user-theme-card-bg")).toBe(
      neutralPageSurfaceColors.card,
    );
    expect(style.getPropertyValue("--user-theme-card-shadow")).toBe("none");
  });

  it("铺设全屏页面背景并使用统一的内容宽度", () => {
    const { container } = render(
      <SettingsPageLayout title="账户管理">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );

    expect(
      within(container).getByTestId("settings-page-background"),
    ).toHaveStyle({
      background: "var(--user-theme-page-bg)",
      inset: "0",
      position: "fixed",
    });
    expect(within(container).getByRole("main")).toHaveClass(
      "MuiContainer-maxWidthXs",
    );
  });

  it("stickyHeader 时标题行与 toolbar 一起固定，内容不固定", () => {
    const { container } = render(
      <SettingsPageLayout
        stickyHeader
        title="操作记录"
        toolbar={<p>筛选一排</p>}
      >
        <p>页面内容</p>
      </SettingsPageLayout>,
    );
    const view = within(container);
    const stickyRow = view.getByText("筛选一排").parentElement;

    expect(stickyRow).toHaveStyle({ position: "sticky" });
    expect(stickyRow).toContainElement(
      view.getByRole("heading", { name: "操作记录" }),
    );
    expect(stickyRow).not.toContainElement(view.getByText("页面内容"));
  });

  it("未传 stickyHeader 时标题行不固定", () => {
    const { container } = render(
      <SettingsPageLayout title="个人资料">
        <p>页面内容</p>
      </SettingsPageLayout>,
    );
    const heading = within(container).getByRole("heading", {
      name: "个人资料",
    });

    let element: HTMLElement | null = heading;
    while (element && getComputedStyle(element).position !== "sticky") {
      element = element.parentElement;
    }
    expect(element).toBeNull();
  });
});
