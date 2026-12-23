import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { SearchNoResults } from "./SearchNoResults";

describe("SearchNoResults", () => {
  it("显示搜索无结果插画与「无搜索结果」", () => {
    render(<SearchNoResults />, { wrapper: UserThemeProvider });

    expect(screen.getByText("无搜索结果")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "搜索无结果插图" })).toBeVisible();
  });

  it("可在标题下方放操作按钮", () => {
    render(<SearchNoResults action={<button type="button">新增</button>} />, {
      wrapper: UserThemeProvider,
    });

    expect(screen.getByRole("button", { name: "新增" })).toBeInTheDocument();
  });
});
