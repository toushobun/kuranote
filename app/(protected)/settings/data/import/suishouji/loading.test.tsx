import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import SuishoujiImportLoading from "./loading";

afterEach(() => {
  cleanup();
});

describe("SuishoujiImportLoading", () => {
  it("显示随手记导入页面的加载状态", () => {
    const { container } = render(<SuishoujiImportLoading />);

    expect(
      within(container).getByRole("status", { name: "随手记导入页面加载中" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("heading", { name: "从随手记导入" }),
    ).toBeInTheDocument();
  });
});
