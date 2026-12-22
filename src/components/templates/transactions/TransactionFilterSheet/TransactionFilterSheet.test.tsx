import type { ComponentProps } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  emptyTransactionFilterOptions,
  type TransactionFilterOptions,
} from "types/transactions";

import { TransactionFilterSheet } from "./TransactionFilterSheet";

const filterOptions: TransactionFilterOptions = {
  ...emptyTransactionFilterOptions,
  accounts: [{ currency: "JPY", id: "cash", name: "现金", type: "cash" }],
  categories: [
    {
      iconName: "food",
      id: "food",
      name: "餐饮",
      parentId: null,
      parentName: null,
      type: "expense",
    },
    {
      iconName: "bento",
      id: "lunch",
      name: "午餐",
      parentId: "food",
      parentName: "餐饮",
      type: "expense",
    },
    {
      iconName: "income",
      id: "salary",
      name: "工资",
      parentId: null,
      parentName: null,
      type: "income",
    },
  ],
  holders: [
    { id: "holder-me", name: "我" },
    { id: "none", name: "未指定持有人" },
  ],
  members: [
    { id: "member-me", name: "我" },
    { id: "member-wife", name: "妻" },
  ],
  merchants: [
    {
      hasTransactions: true,
      icon_url: null,
      id: "seven",
      name: "7-Eleven",
      searchTexts: [],
      tags: [],
    },
  ],
};

function renderSheet(
  props: Partial<ComponentProps<typeof TransactionFilterSheet>> = {},
) {
  const onChangeFilters = vi.fn();
  const onChangeGroupBy = vi.fn();
  render(
    <TransactionFilterSheet
      draftFilters={{ recordType: "all" }}
      draftGroupBy="month"
      filterOptions={filterOptions}
      isPending={false}
      onApply={vi.fn()}
      onChangeFilters={onChangeFilters}
      onChangeGroupBy={onChangeGroupBy}
      onClose={vi.fn()}
      onReset={vi.fn()}
      open
      {...props}
    />,
  );
  return { onChangeFilters, onChangeGroupBy };
}

describe("TransactionFilterSheet", () => {
  it("用分段切换选择收支类型", () => {
    const { onChangeFilters } = renderSheet();

    fireEvent.click(screen.getByRole("button", { name: "支出" }));

    expect(onChangeFilters).toHaveBeenCalledWith({ recordType: "expense" });
  });

  it("换成收入时去掉支出分类", () => {
    const { onChangeFilters } = renderSheet({
      draftFilters: { categoryId: "lunch", recordType: "expense" },
    });

    fireEvent.click(screen.getByRole("button", { name: "收入" }));

    expect(onChangeFilters).toHaveBeenCalledWith({
      categoryId: undefined,
      parentCategoryId: undefined,
      recordType: "income",
    });
  });

  it("在选分类抽屉里选整个大分类", () => {
    const { onChangeFilters } = renderSheet({
      draftFilters: { recordType: "expense" },
    });

    fireEvent.click(screen.getByRole("button", { name: "分类：全部" }));
    fireEvent.click(screen.getByRole("button", { name: "全部餐饮" }));

    expect(onChangeFilters).toHaveBeenCalledWith({
      categoryId: undefined,
      parentCategoryId: "food",
      recordType: "expense",
    });
    // 支出时不列出收入分类。
    expect(screen.queryByRole("button", { name: "全部工资" })).toBeNull();
  });

  it("已选分类显示名称并可直接去掉", () => {
    const { onChangeFilters } = renderSheet({
      draftFilters: { categoryId: "lunch", recordType: "all" },
    });

    expect(screen.getByText("餐饮 / 午餐")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "去掉分类筛选" }));

    expect(onChangeFilters).toHaveBeenCalledWith({
      categoryId: undefined,
      parentCategoryId: undefined,
      recordType: "all",
    });
  });

  it("复用记账的选商家画面选择商家", () => {
    const { onChangeFilters } = renderSheet();

    fireEvent.click(screen.getByRole("button", { name: "商家：全部" }));
    fireEvent.click(screen.getByRole("button", { name: "7-Eleven" }));

    expect(onChangeFilters).toHaveBeenCalledWith({
      merchantId: "seven",
      recordType: "all",
    });
  });

  it("复用记账的账户列表选择账户", () => {
    const { onChangeFilters } = renderSheet();

    fireEvent.click(screen.getByRole("button", { name: "账户：全部" }));
    fireEvent.click(screen.getByRole("radio", { name: "现金 JPY" }));

    expect(onChangeFilters).toHaveBeenCalledWith({
      accountId: "cash",
      recordType: "all",
    });
  });

  it("持有人与记录人直接点标签选择", () => {
    const { onChangeFilters } = renderSheet();

    fireEvent.click(
      within(screen.getByRole("group", { name: "持有人" })).getByRole(
        "button",
        { name: "未指定持有人" },
      ),
    );
    expect(onChangeFilters).toHaveBeenLastCalledWith({
      holderId: "none",
      recordType: "all",
    });

    fireEvent.click(
      within(screen.getByRole("group", { name: "记录人" })).getByRole(
        "button",
        { name: "妻" },
      ),
    );
    expect(onChangeFilters).toHaveBeenLastCalledWith({
      memberId: "member-wife",
      recordType: "all",
    });
  });

  it("只有一位记录人时不显示记录人", () => {
    renderSheet({
      filterOptions: {
        ...filterOptions,
        members: [{ id: "member-me", name: "我" }],
      },
    });

    expect(screen.queryByRole("group", { name: "记录人" })).toBeNull();
  });

  it("分组可选择「持有人」", () => {
    const { onChangeGroupBy } = renderSheet({ draftGroupBy: "holder" });

    const holderChip = within(
      screen.getByRole("group", { name: "分组" }),
    ).getByRole("button", { name: "持有人" });
    expect(holderChip).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      within(screen.getByRole("group", { name: "分组" })).getByRole("button", {
        name: "日",
      }),
    );

    expect(onChangeGroupBy).toHaveBeenCalledWith("day");
  });

  describe("日期", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-06-18T03:00:00.000Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function dateChip(name: string) {
      return within(screen.getByRole("group", { name: "日期" })).getByRole(
        "button",
        { name },
      );
    }

    it("快捷选项写入整月日期", () => {
      const { onChangeFilters } = renderSheet();

      fireEvent.click(dateChip("上月"));

      expect(onChangeFilters).toHaveBeenCalledWith({
        dateFrom: "2026-05-01",
        dateTo: "2026-05-31",
        recordType: "all",
      });
    });

    it("当前日期范围对应的快捷选项显示为已选", () => {
      renderSheet({
        draftFilters: {
          dateFrom: "2026-06-01",
          dateTo: "2026-06-30",
          recordType: "all",
        },
      });

      expect(dateChip("本月")).toHaveAttribute("aria-pressed", "true");
      expect(screen.queryByRole("button", { name: "选择开始日期" })).toBeNull();
    });

    it("选自定义后通过日历选择开始日期", () => {
      const { onChangeFilters } = renderSheet();

      fireEvent.click(dateChip("自定义"));
      fireEvent.click(screen.getByRole("button", { name: "选择开始日期" }));
      fireEvent.click(screen.getByRole("button", { name: "2026年6月10日" }));

      expect(onChangeFilters).toHaveBeenCalledWith({
        dateFrom: "2026-06-10",
        recordType: "all",
      });
    });

    it("对不上快捷选项的日期直接显示自定义", () => {
      renderSheet({
        draftFilters: { dateFrom: "2026-06-10", recordType: "all" },
      });

      expect(dateChip("自定义")).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: "选择结束日期" }),
      ).toBeInTheDocument();
    });
  });

  it("应用处理中显示应用中并防止再次应用", () => {
    const onApply = vi.fn();
    renderSheet({ isPending: true, onApply });

    const button = screen.getByRole("button", { name: "应用中…" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onApply).not.toHaveBeenCalled();
  });
});
