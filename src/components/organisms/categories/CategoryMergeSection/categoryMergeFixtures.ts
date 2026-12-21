import type { Category, CategoryTreeItem } from "types/categories";

const base = {
  created_at: "2026-01-01T00:00:00.000Z",
  sort_order: 10,
  type: "expense" as const,
};

function child(
  id: string,
  name: string,
  icon: string,
  parentId: string,
): Category {
  return { ...base, icon_name: icon, id, name, parent_id: parentId };
}

export const categoryMergeIds = {
  breakfast: "00000000-0000-4000-8000-000000001203",
  coffee: "00000000-0000-4000-8000-000000001205",
  dining: "00000000-0000-4000-8000-000000001201",
  eatingOut: "00000000-0000-4000-8000-000000001204",
  lunch: "00000000-0000-4000-8000-000000001206",
  salary: "00000000-0000-4000-8000-000000001210",
  shopping: "00000000-0000-4000-8000-000000001202",
  train: "00000000-0000-4000-8000-000000001207",
} as const;

const ids = categoryMergeIds;

/** 合并小分类的 Story / 测试共用数据：餐饮、日常购物两个支出大分类与一个收入大分类。 */
export const categoryMergeTree: CategoryTreeItem[] = [
  {
    ...base,
    children: [
      child(ids.breakfast, "早餐", "bread", ids.dining),
      child(ids.lunch, "午餐", "bento", ids.dining),
      child(ids.eatingOut, "外食", "noodles", ids.dining),
    ],
    icon_name: "dining",
    id: ids.dining,
    name: "餐饮",
    parent_id: null,
  },
  {
    ...base,
    children: [
      child(ids.coffee, "午餐 2", "coffee", ids.shopping),
      child(ids.train, "电车", "train", ids.shopping),
    ],
    icon_name: "supermarket",
    id: ids.shopping,
    name: "日常购物",
    parent_id: null,
  },
  {
    ...base,
    children: [],
    icon_name: "income",
    id: ids.salary,
    name: "工资",
    parent_id: null,
    type: "income",
  },
];

export const categoryMergeRecordCounts = {
  [ids.breakfast]: 31,
  [ids.coffee]: 17,
  [ids.eatingOut]: 12,
  [ids.lunch]: 58,
};
