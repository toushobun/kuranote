import { describe, expect, it } from "vitest";

import { getSpendingSubjectFilters } from "./spendingSubject";

describe("getSpendingSubjectFilters", () => {
  it.each([
    ["merchant", "merchantId"],
    ["parentCategory", "parentCategoryId"],
    ["category", "categoryId"],
    ["account", "accountId"],
  ] as const)("%s 对应筛选条件 %s", (kind, key) => {
    expect(getSpendingSubjectFilters({ id: "x", kind })).toEqual({
      [key]: "x",
      recordType: "all",
    });
  });
});
