// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { categoryDetailPagePath, routePaths } from "config/paths";
import { revalidateCategoryMutation } from "internal/category/adapter/next/revalidate";

describe("revalidateCategoryMutation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("只失效分类管理与分类详情页面", () => {
    revalidateCategoryMutation();

    expect(vi.mocked(revalidatePath).mock.calls).toEqual([
      [routePaths.categories],
      [categoryDetailPagePath, "page"],
    ]);
  });
});
