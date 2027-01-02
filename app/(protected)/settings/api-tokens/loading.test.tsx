import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import SettingsApiTokensLoading from "./loading";

afterEach(() => {
  cleanup();
});

describe("SettingsApiTokensLoading", () => {
  it("显示 API 令牌页的加载状态", () => {
    const { container } = render(<SettingsApiTokensLoading />);

    expect(
      within(container).getByRole("status", { name: "API 令牌加载中" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("link", { name: "返回个人主页" }),
    ).toHaveAttribute("href", "/settings/profile");
    // 「生成」按钮直接显示，读取完成前不能点。
    expect(
      within(container)
        .getByRole("button", { name: "生成", hidden: true })
        .closest("[inert]"),
    ).not.toBeNull();
  });
});
