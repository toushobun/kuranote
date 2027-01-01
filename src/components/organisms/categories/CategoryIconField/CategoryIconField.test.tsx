import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategoryIconField } from "./CategoryIconField";
import { categoryIconGroups } from "config/categoryIcons";
import { findKuraItemIcon } from "test/kuraItemIcon";

afterEach(() => {
  cleanup();
});

const foodGroupIconCount = categoryIconGroups.find(
  (group) => group.id === "foodDrink",
)?.options.length;

describe("CategoryIconField", () => {
  it("显示当前图标并提交隐藏字段", () => {
    const { container } = render(
      <CategoryIconField onChange={vi.fn()} value="noodles" />,
    );

    expect(screen.getByLabelText("当前分类图标：面条")).toBeInTheDocument();
    expect(container.querySelector('input[name="iconName"]')).toHaveValue(
      "noodles",
    );
  });

  it("分组展示并确认选择图标", () => {
    const onChange = vi.fn();
    render(<CategoryIconField onChange={onChange} value="noodles" />);

    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    expect(screen.getByRole("dialog")).not.toHaveClass(
      "MuiDialog-paperFullScreen",
    );
    expect(screen.getByRole("dialog")).toHaveClass("MuiDialog-paperWidthSm");
    expect(
      findKuraItemIcon(screen.getByRole("dialog"), "dining"),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: `食物饮料 ${foodGroupIconCount}个图标`,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择咖啡图标" })).toBeVisible();
    expect(screen.getByRole("button", { name: "选择面条图标" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "选择咖啡图标" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "确定" }));

    expect(onChange).toHaveBeenCalledWith("coffee");
  });

  it("可用关键词搜索分类图标", () => {
    render(<CategoryIconField onChange={vi.fn()} value="noodles" />);

    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    fireEvent.change(screen.getByRole("textbox", { name: "搜索图标" }), {
      target: { value: "居酒屋" },
    });

    expect(screen.getByRole("button", { name: "选择啤酒图标" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "选择面条图标" }),
    ).not.toBeInTheDocument();
  });

  it("取消选择时保留原图标", () => {
    const onChange = vi.fn();
    render(<CategoryIconField onChange={onChange} value="noodles" />);

    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    fireEvent.click(screen.getByRole("button", { name: "选择汉堡图标" }));
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
