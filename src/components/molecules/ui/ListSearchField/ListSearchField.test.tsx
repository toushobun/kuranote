import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ListSearchField } from "./ListSearchField";

describe("ListSearchField", () => {
  it("输入时回传文字，右边显示传入的按钮", () => {
    const onChange = vi.fn();
    render(
      <ListSearchField
        ariaLabel="搜索商家"
        onChange={onChange}
        placeholder="搜索商家名称"
        trailing={<button type="button">选择</button>}
        value=""
      />,
    );

    const search = screen.getByRole("searchbox", { name: "搜索商家" });
    expect(search).toHaveAttribute("placeholder", "搜索商家名称");
    expect(search).toHaveAttribute("enterkeyhint", "search");
    fireEvent.change(search, { target: { value: "麦" } });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("麦");
    expect(screen.getByRole("button", { name: "选择" })).toBeInTheDocument();
  });
});
