// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadCategoryDetailView } from "internal/category/adapter/next/loadCategoryViews";

const mocks = vi.hoisted(() => ({
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  getCategoriesView: vi.fn(),
  getCurrentLedgerContext: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  redirect: vi.fn(),
}));
vi.mock("internal/ledger/adapter/next/currentLedgerContext", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const parentId = "00000000-0000-4000-8000-000000000041";
const childId = "00000000-0000-4000-8000-000000000042";
const child = { id: childId, name: "午餐", parent_id: parentId };
const parent = {
  children: [child],
  id: parentId,
  name: "餐饮",
  parent_id: null,
};
const view = {
  canManageCategories: true,
  categories: [parent],
  parentOptions: [],
};

describe("loadCategoryDetailView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentLedgerContext.mockResolvedValue({
      currentLedger: { id: ledgerId },
      userId,
    });
    mocks.createServerRequestDependencies.mockResolvedValue({});
    mocks.createRequestContainer.mockReturnValue({
      category: { service: { getCategoriesView: mocks.getCategoriesView } },
    });
    mocks.getCategoriesView.mockResolvedValue(view);
  });

  it("大分类带小分类，没有所属大分类", async () => {
    await expect(loadCategoryDetailView(parentId)).resolves.toEqual({
      ...view,
      category: parent,
      parent: null,
    });
    expect(mocks.getCategoriesView).toHaveBeenCalledWith({ ledgerId, userId });
  });

  it("小分类带所属大分类", async () => {
    await expect(loadCategoryDetailView(childId)).resolves.toEqual({
      ...view,
      category: { ...child, children: [] },
      parent,
    });
  });

  it("没有这个分类或 ID 不是 UUID 时显示 404", async () => {
    await expect(
      loadCategoryDetailView("00000000-0000-4000-8000-000000000099"),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(loadCategoryDetailView("bad")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });
});
