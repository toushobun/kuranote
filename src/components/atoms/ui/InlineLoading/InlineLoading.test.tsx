import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InlineLoading } from "./InlineLoading";

describe("InlineLoading", () => {
  it("默认以「读取中…」作为转圈的读屏名称", () => {
    render(<InlineLoading />);
    expect(
      screen.getByRole("progressbar", { name: "读取中…" }),
    ).toBeInTheDocument();
  });

  it("可以指定读屏名称", () => {
    render(<InlineLoading label="关联候选读取中…" />);
    expect(
      screen.getByRole("progressbar", { name: "关联候选读取中…" }),
    ).toBeInTheDocument();
  });
});
