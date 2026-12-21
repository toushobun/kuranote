import { describe, expect, it } from "vitest";

import { buildCategoryMergeGroups } from "./categoryMergeOptions";
import { categoryMergeIds, categoryMergeTree } from "./categoryMergeFixtures";

const lunch = categoryMergeTree[0].children[1];

describe("buildCategoryMergeGroups", () => {
  it("按大分类分组，排除自己与其他类型，标出写法相近的", () => {
    const groups = buildCategoryMergeGroups(categoryMergeTree, lunch);

    expect(groups.map((group) => group.parentName)).toEqual([
      "餐饮",
      "日常购物",
    ]);
    expect(groups[0].options.map(({ category }) => category.name)).toEqual([
      "早餐",
      "外食",
    ]);
    expect(
      groups[1].options.find(
        ({ category }) => category.id === categoryMergeIds.coffee,
      )?.similar,
    ).toBe(true);
  });

  it("按关键词筛选，没有命中的大分类不显示", () => {
    const groups = buildCategoryMergeGroups(categoryMergeTree, lunch, " 电 ");
    expect(groups).toHaveLength(1);
    expect(groups[0].options[0].category.name).toBe("电车");
  });

  it("系统小分类与系统大分类不能作为合并对象", () => {
    const tree = [
      {
        ...categoryMergeTree[0],
        children: [
          ...categoryMergeTree[0].children,
          {
            ...lunch,
            id: "system",
            name: "手续费",
            system_key: "transfer_fee" as const,
          },
        ],
      },
      { ...categoryMergeTree[1], system_key: "transfer_fee" as const },
    ];
    const names = buildCategoryMergeGroups(tree, lunch).flatMap((group) =>
      group.options.map(({ category }) => category.name),
    );
    expect(names).toEqual(["早餐", "外食"]);
  });
});
