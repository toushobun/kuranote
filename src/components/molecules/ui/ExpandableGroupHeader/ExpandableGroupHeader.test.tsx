import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ExpandableGroupHeader,
  expandableGroupContentInset,
} from "./ExpandableGroupHeader";

describe("ExpandableGroupHeader", () => {
  it("点整行切换展开，按状态显示展开 / 收起的读屏名称", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <ExpandableGroupHeader
        caption="3 个商家"
        expanded={false}
        icon="dining"
        name="餐饮"
        onToggle={onToggle}
      />,
    );

    const toggle = screen.getByRole("button", { name: "展开餐饮" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("3 个商家");
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(
      <ExpandableGroupHeader
        expanded
        icon="dining"
        name="餐饮"
        onToggle={onToggle}
      />,
    );
    expect(screen.getByRole("button", { name: "收起餐饮" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("右侧操作放在展开按钮外，点击操作不会切换展开", () => {
    const onToggle = vi.fn();
    render(
      <ExpandableGroupHeader
        actions={<button type="button">编辑餐饮</button>}
        expanded={false}
        icon={null}
        iconFallback="tag-default"
        name="餐饮"
        onToggle={onToggle}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("展开内容的左缩进等于箭头宽度加两侧外边距与间隔，与分组图标左边对齐", () => {
    expect(expandableGroupContentInset).toEqual({ xs: "36px", sm: "40px" });
  });
});
