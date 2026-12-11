import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { appZIndex } from "theme/zIndex";

import {
  dateTimePickerDrawerSx,
  TransactionDateTimePicker,
} from "./TransactionDateTimePicker";

describe("TransactionDateTimePicker", () => {
  it("编辑模式使用调用方标题并通过完成按钮关闭", () => {
    const onClose = vi.fn();
    render(
      <TransactionDateTimePicker
        date="2026-07-20"
        time="10:30:47"
        onDateChange={vi.fn()}
        editor={{ open: true, onClose, title: "自定义时间标题" }}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "自定义时间标题" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "关闭自定义时间标题编辑" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "完成" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("抽屉层级高于底部导航栏和 Dialog，避免被遮挡", () => {
    expect(dateTimePickerDrawerSx.zIndex).toBeGreaterThan(
      bottomNavigationLayout.navigationZIndex,
    );
    expect(dateTimePickerDrawerSx.zIndex).toBeGreaterThan(appZIndex.dialog);
    expect(dateTimePickerDrawerSx.zIndex).toBeGreaterThan(appZIndex.dropdown);
  });

  it("显示日期时间并在抽屉中选择日期", async () => {
    const onDateChange = vi.fn();
    render(
      <TransactionDateTimePicker
        date="2026-07-20"
        onDateChange={onDateChange}
        onTimeChange={vi.fn()}
        time="10:30:00"
      />,
    );

    expect(screen.getByText("2026年07月20日 10:30:00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择记账时间" }));

    expect(
      await screen.findByRole("grid", { name: "记账日期" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择时刻" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "2026年7月15日" }));
    expect(onDateChange).toHaveBeenCalledWith("2026-07-15");
  });

  it("日期模式不显示时间选择行", async () => {
    render(
      <TransactionDateTimePicker
        date="2026-07-20"
        fieldLabel="记账日期"
        onDateChange={vi.fn()}
        openPickerLabel="选择记账日期"
        showTime={false}
      />,
    );

    expect(screen.getByText("2026年07月20日")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择记账日期" }));

    await screen.findByRole("grid", { name: "记账日期" });
    expect(
      screen.getByRole("heading", { name: "记账日期" }).parentElement,
    ).toHaveAttribute("data-bottom-sheet-drag-header");
    expect(screen.queryByRole("button", { name: "选择时刻" })).toBeNull();
  });

  it("完成按钮关闭抽屉", async () => {
    render(
      <TransactionDateTimePicker
        date="2026-07-20"
        onDateChange={vi.fn()}
        time="10:30:00"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "选择记账时间" }));
    fireEvent.click(await screen.findByRole("button", { name: "完成" }));

    await waitFor(() =>
      expect(screen.queryByRole("grid", { name: "记账日期" })).toBeNull(),
    );
  });
});
