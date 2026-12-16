import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import SettingsTemporaryMemoLoading from "./loading";

afterEach(() => {
  cleanup();
});

describe("SettingsTemporaryMemoLoading", () => {
  it("显示临时备忘录的加载状态", () => {
    const { container } = render(<SettingsTemporaryMemoLoading />);

    expect(
      within(container).getByRole("status", { name: "临时备忘录加载中" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("link", { name: "返回个人主页" }),
    ).toHaveAttribute("href", "/settings/profile");
  });
});
