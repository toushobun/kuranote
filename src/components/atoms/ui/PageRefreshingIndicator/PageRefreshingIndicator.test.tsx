import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageRefreshingIndicator } from "./PageRefreshingIndicator";

afterEach(() => {
  cleanup();
});

describe("PageRefreshingIndicator", () => {
  it("显示「获取最新信息」，不挡点击", () => {
    render(<PageRefreshingIndicator placement="fixed" />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("获取最新信息");
    expect(status).toHaveStyle({ pointerEvents: "none", position: "fixed" });
  });

  it("放在标题旁时跟着标题排列", () => {
    render(<PageRefreshingIndicator placement="inline" />);

    expect(screen.getByRole("status")).not.toHaveStyle({ position: "fixed" });
  });
});
