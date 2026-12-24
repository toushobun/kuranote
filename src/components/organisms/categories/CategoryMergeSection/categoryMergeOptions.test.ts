import { describe, expect, it } from "vitest";

import { buildCategoryMergeChoices } from "./categoryMergeOptions";
import { categoryMergeIds, categoryMergeTree } from "./categoryMergeFixtures";

const lunch = categoryMergeTree[0].children[1];

function optionNames(
  options: readonly { category: { name: string } }[],
): string[] {
  return options.map(({ category }) => category.name);
}

describe("buildCategoryMergeChoices", () => {
  it("写法相近的排最前，其余按大分类分组，排除自己与其他类型", () => {
    const { groups, similar } = buildCategoryMergeChoices(
      categoryMergeTree,
      lunch,
    );

    expect(similar.map(({ category }) => category.id)).toEqual([
      categoryMergeIds.coffee,
    ]);
    expect(similar[0].parentName).toBe("日常购物");
    expect(groups.map((group) => group.parentName)).toEqual([
      "餐饮",
      "日常购物",
    ]);
    expect(optionNames(groups[0].options)).toEqual(["早餐", "外食"]);
    expect(optionNames(groups[1].options)).toEqual(["电车"]);
  });

  it("只剩相近小分类的大分类不再单独显示", () => {
    const tree = [
      categoryMergeTree[0],
      {
        ...categoryMergeTree[1],
        children: [categoryMergeTree[1].children[0]],
      },
    ];
    const { groups, similar } = buildCategoryMergeChoices(tree, lunch);
    expect(optionNames(similar)).toEqual(["午餐 2"]);
    expect(groups.map((group) => group.parentName)).toEqual(["餐饮"]);
  });

  it("按关键词筛选，没有命中的大分类不显示", () => {
    const { groups, similar } = buildCategoryMergeChoices(
      categoryMergeTree,
      lunch,
      " 电 ",
    );
    expect(similar).toHaveLength(0);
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
    const { groups, similar } = buildCategoryMergeChoices(tree, lunch);
    expect(similar).toHaveLength(0);
    expect(groups.flatMap((group) => optionNames(group.options))).toEqual([
      "早餐",
      "外食",
    ]);
  });
});
