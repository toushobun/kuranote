import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LedgerSpecialStatusSetting } from "./LedgerSpecialStatusSetting";

describe("LedgerSpecialStatusSetting", () => {
  it("允许管理员启停功能并预览固定状态", () => {
    const onChange = vi.fn();
    render(
      <LedgerSpecialStatusSetting enabled onChange={onChange} state="ready" />,
    );

    expect(screen.getByText("待报销")).toBeInTheDocument();
    expect(screen.getByText("已结清")).toBeInTheDocument();
    expect(screen.queryByText("已倒赚")).not.toBeInTheDocument();
    expect(screen.getByText("待退款")).toBeInTheDocument();
    expect(screen.getByText("已退款")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "启用特殊状态" }));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("普通成员只能查看设置", () => {
    render(
      <LedgerSpecialStatusSetting
        canEdit={false}
        enabled={false}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("switch", { name: "启用特殊状态" })).toBeDisabled();
    expect(screen.getByText(/只有管理员或所有者/)).toBeInTheDocument();
  });

  it("关闭状态不显示徽标预览", () => {
    render(<LedgerSpecialStatusSetting enabled={false} onChange={vi.fn()} />);

    expect(screen.queryByText("待退款")).not.toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "启用特殊状态" }),
    ).not.toBeChecked();
  });

  it("错误时显示反馈并允许重试", () => {
    const onRetry = vi.fn();
    render(
      <LedgerSpecialStatusSetting
        enabled={false}
        onChange={vi.fn()}
        onRetry={onRetry}
        state="error"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
