import { describe, expect, it, vi } from "vitest";

import type { CategorySummaryDbRow } from "internal/db-types";
import { describeAcrossDefaultLocales } from "test/defaultCollationLocale";

import {
  buildFormCategoryOptions,
  excludeDisabledAccounts,
  loadTransactionFilterOptions,
} from "./options";

function createCategory(
  overrides: Partial<CategorySummaryDbRow>,
): CategorySummaryDbRow {
  return {
    id: "category-1",
    name: "分类",
    parent_id: null,
    type: "expense",
    ...overrides,
  };
}

describe("buildFormCategoryOptions", () => {
  it("按父分类的自定义顺序展开子分类并保留组内顺序，带上父分类图标", () => {
    const rows = [
      createCategory({
        id: "food-lunch",
        name: "午饭",
        parent_id: "food",
      }),
      createCategory({
        id: "transport-train",
        name: "电车",
        parent_id: "transport",
      }),
      createCategory({
        id: "food-dinner",
        name: "晚饭",
        parent_id: "food",
      }),
      createCategory({
        id: "transport-taxi",
        name: "出租车",
        parent_id: "transport",
      }),
      createCategory({ id: "transport", name: "交通" }),
      createCategory({ icon_name: "dining", id: "food", name: "食品" }),
    ];

    expect(buildFormCategoryOptions(rows)).toEqual([
      {
        iconName: null,
        id: "transport-train",
        name: "电车",
        parentIconName: null,
        parentId: "transport",
        parentName: "交通",
        type: "expense",
      },
      {
        iconName: null,
        id: "transport-taxi",
        name: "出租车",
        parentIconName: null,
        parentId: "transport",
        parentName: "交通",
        type: "expense",
      },
      {
        iconName: null,
        id: "food-lunch",
        name: "午饭",
        parentIconName: "dining",
        parentId: "food",
        parentName: "食品",
        type: "expense",
      },
      {
        iconName: null,
        id: "food-dinner",
        name: "晚饭",
        parentIconName: "dining",
        parentId: "food",
        parentName: "食品",
        type: "expense",
      },
    ]);
  });

  it("父分类不存在时仍保留子分类，并带上分类图标", () => {
    const rows = [
      createCategory({
        icon_name: "group-other",
        id: "orphan-child",
        name: "孤立分类",
        parent_id: "missing-parent",
      }),
      createCategory({
        id: "food-lunch",
        name: "午饭",
        parent_id: "food",
      }),
      createCategory({ id: "food", name: "食品" }),
    ];

    expect(buildFormCategoryOptions(rows)).toEqual([
      {
        iconName: null,
        id: "food-lunch",
        name: "午饭",
        parentIconName: null,
        parentId: "food",
        parentName: "食品",
        type: "expense",
      },
      {
        iconName: "group-other",
        id: "orphan-child",
        name: "孤立分类",
        parentId: "missing-parent",
        parentName: null,
        type: "expense",
      },
    ]);
  });
});

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";

function loadFilterOptions({
  listTransactionHolderOptions = vi.fn().mockResolvedValue([]),
  memberNames = [],
}: {
  listTransactionHolderOptions?: Parameters<
    typeof loadTransactionFilterOptions
  >[0]["accountQueryService"]["listTransactionHolderOptions"];
  memberNames?: string[];
}) {
  return loadTransactionFilterOptions(
    {
      accountQueryService: {
        getTransactionContext: vi.fn(),
        listTransactionHolderOptions,
        listTransactionOptionsWithHolders: vi.fn().mockResolvedValue([]),
        listTransactionOptions: vi.fn(),
      },
      categoryQueryService: {
        findSummariesByIds: vi.fn(),
        listActiveSummaries: vi.fn().mockResolvedValue([]),
      },
      currentUserId: userId,
      merchantQueryService: {
        findSummariesByIds: vi.fn(),
        listActiveOptionsWithTags: vi
          .fn()
          .mockResolvedValue({ merchants: [], tags: [] }),
        listActiveOptions: vi.fn(),
      },
      transactionRepository: {
        findUserSummaries: vi
          .fn()
          .mockResolvedValue(
            memberNames.map((name) => ({ display_name: name, id: name })),
          ),
        listActiveMemberIds: vi.fn().mockResolvedValue(memberNames),
      },
    },
    {
      baseCurrency: "JPY",
      currentUserRole: "owner",
      id: ledgerId,
      name: "家庭账本",
    },
  );
}

describeAcrossDefaultLocales("成员候选的排序", () => {
  it("交易筛选的成员候选按固定 locale 排序", async () => {
    const options = await loadFilterOptions({
      memberNames: ["Alpha", "妻子", "奶奶"],
    });

    expect(options.members.map((member) => member.name)).toEqual([
      "奶奶",
      "妻子",
      "Alpha",
    ]);
  });
});

describe("loadTransactionFilterOptions", () => {
  it("持有人候选来自账户模块，末尾追加「未指定持有人」", async () => {
    const listTransactionHolderOptions = vi.fn().mockResolvedValue([
      { id: "placeholder-grandma", name: "奶奶" },
      { id: userId, name: "我" },
    ]);

    const options = await loadFilterOptions({ listTransactionHolderOptions });

    expect(listTransactionHolderOptions).toHaveBeenCalledWith({
      ledgerId,
      userId,
    });
    expect(options.holders).toEqual([
      { id: "placeholder-grandma", name: "奶奶" },
      { id: userId, name: "我" },
      { id: "none", name: "未指定持有人" },
    ]);
  });
});

describe("excludeDisabledAccounts", () => {
  const accounts = [
    { id: "cash" },
    { id: "old-card", is_disabled: true },
    { id: "bank", is_disabled: false },
  ];

  it("去掉停用的账户（#1597）", () => {
    expect(excludeDisabledAccounts(accounts).map(({ id }) => id)).toEqual([
      "cash",
      "bank",
    ]);
  });

  it("保留指定的停用账户", () => {
    expect(
      excludeDisabledAccounts(accounts, ["old-card"]).map(({ id }) => id),
    ).toEqual(["cash", "old-card", "bank"]);
  });
});
