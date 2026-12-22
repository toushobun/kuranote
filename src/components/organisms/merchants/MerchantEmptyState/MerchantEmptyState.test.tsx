import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { MerchantEmptyState } from "./MerchantEmptyState";

describe("MerchantEmptyState", () => {
  it("还没有商家时管理员可以添加第一个商家", () => {
    const onCreate = vi.fn();
    render(
      <MerchantEmptyState canManageMerchants kind="none" onCreate={onCreate} />,
      { wrapper: UserThemeProvider },
    );

    expect(screen.getByText("还没有商家")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "添加第一个商家" }));
    expect(onCreate).toHaveBeenCalledOnce();
  });

  it("只读成员不显示添加按钮", () => {
    render(<MerchantEmptyState canManageMerchants={false} kind="none" />, {
      wrapper: UserThemeProvider,
    });

    expect(
      screen.getByText("当前账本还没有可查看的商家。"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("搜索没有结果时显示搜索插图与关键词", () => {
    render(<MerchantEmptyState keyword="不存在" kind="search" />, {
      wrapper: UserThemeProvider,
    });

    expect(
      screen.getByRole("img", { name: "拿着放大镜寻找商家的猫咪" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("没有找到与“不存在”匹配的名称、别名或备注。"),
    ).toBeInTheDocument();
  });
});
