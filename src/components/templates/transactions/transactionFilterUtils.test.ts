import { describe, expect, it } from "vitest";

import {
  emptyTransactionFilterOptions,
  type TransactionFilterOptions,
} from "types/transactions";

import {
  buildActiveFilterChips,
  getGroupDisplayLabel,
  hasActiveTransactionFilters,
  removeActiveFilter,
  serializeTransactionFilters,
} from "./transactionFilterUtils";

const filterOptions: TransactionFilterOptions = {
  ...emptyTransactionFilterOptions,
  categories: [
    {
      iconName: "coffee",
      id: "coffee",
      name: "咖啡",
      parentId: "food",
      parentName: "饮食",
      type: "expense",
    },
  ],
  holders: [
    { id: "user-me", name: "我" },
    { id: "none", name: "未指定持有人" },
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

describe("transactionFilterUtils 持有人（#909）", () => {
  it("持有人筛选视为有效筛选，并显示持有人名称", () => {
    const filters = { holderId: "none", recordType: "all" as const };

    expect(hasActiveTransactionFilters(filters)).toBe(true);
    expect(buildActiveFilterChips(filters, filterOptions)).toEqual([
      { key: "holderId", label: "未指定持有人" },
    ]);
  });

  it("持有人筛选参与筛选条件的序列化", () => {
    expect(
      serializeTransactionFilters({ holderId: "user-me", recordType: "all" }),
    ).not.toBe(serializeTransactionFilters({ recordType: "all" }));
  });

  it("按持有人分组的显示名称", () => {
    expect(getGroupDisplayLabel("holder")).toBe("按持有人显示");
  });
});

describe("buildActiveFilterChips（#1310）", () => {
  it("按类型、日期、分类、商家、分组的顺序生成条件标签", () => {
    expect(
      buildActiveFilterChips(
        {
          categoryId: "coffee",
          dateFrom: "2026-12-01",
          dateTo: "2026-12-31",
          merchantId: "seven",
          recordType: "expense",
        },
        filterOptions,
        "day",
      ),
    ).toEqual([
      { key: "recordType", label: "支出" },
      { key: "date", label: "2026年12月" },
      { iconName: "coffee", key: "category", label: "饮食 / 咖啡" },
      {
        avatar: { iconUrl: null, id: "seven", kind: "merchant" },
        key: "merchantId",
        label: "7-Eleven",
      },
      { key: "groupBy", label: "按日显示" },
    ]);
  });

  it("记录人分组显示为按记录人显示", () => {
    expect(getGroupDisplayLabel("member")).toBe("按记录人显示");
  });
});

describe("removeActiveFilter（#1310）", () => {
  it("去掉日期时同时清除开始和结束日期", () => {
    expect(
      removeActiveFilter(
        { dateFrom: "2026-12-01", dateTo: "2026-12-31", recordType: "all" },
        "date",
      ),
    ).toEqual({ dateFrom: undefined, dateTo: undefined, recordType: "all" });
  });

  it("去掉分类时同时清除大分类和小分类", () => {
    expect(
      removeActiveFilter(
        { parentCategoryId: "food", recordType: "expense" },
        "category",
      ),
    ).toEqual({
      categoryId: undefined,
      parentCategoryId: undefined,
      recordType: "expense",
    });
  });

  it("去掉收支类型后恢复全部", () => {
    expect(removeActiveFilter({ recordType: "income" }, "recordType")).toEqual({
      recordType: "all",
    });
  });

  it("特殊状态只去掉对应的一项", () => {
    expect(
      removeActiveFilter(
        {
          recordType: "all",
          specialStatuses: ["pendingReimbursement", "reimbursed"],
        },
        "specialStatus:reimbursed",
      ),
    ).toEqual({ recordType: "all", specialStatuses: ["pendingReimbursement"] });
    expect(
      removeActiveFilter(
        { recordType: "all", specialStatuses: ["reimbursed"] },
        "specialStatus:reimbursed",
      ),
    ).toEqual({ recordType: "all", specialStatuses: undefined });
  });
});
