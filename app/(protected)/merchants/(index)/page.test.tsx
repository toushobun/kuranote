import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addMerchantPresets: vi.fn(),
  loadMerchantPresets: vi.fn(),
  archiveMerchantTag: vi.fn(),
  createMerchantTag: vi.fn(),
  loadMerchantsView: vi.fn(),
  MerchantsTemplate: vi.fn(() => null),
  setPreferredMerchantAlias: vi.fn(),
  reorderMerchantTags: vi.fn(),
  reorderMerchants: vi.fn(),
  updateMerchantTag: vi.fn(),
}));

vi.mock("internal/ledger/adapter/next/loadNoLedgerPageState", () => ({
  loadNoLedgerPageState: vi.fn(async () => null),
}));

vi.mock("internal/merchant/adapter/next/actions", () => ({
  addMerchantPresets: mocks.addMerchantPresets,
  loadMerchantPresets: mocks.loadMerchantPresets,
  archiveMerchantTag: mocks.archiveMerchantTag,
  createMerchantTag: mocks.createMerchantTag,
  setPreferredMerchantAlias: mocks.setPreferredMerchantAlias,
  reorderMerchantTags: mocks.reorderMerchantTags,
  reorderMerchants: mocks.reorderMerchants,
  updateMerchantTag: mocks.updateMerchantTag,
}));
vi.mock("internal/merchant/adapter/next/loadMerchantsView", () => ({
  loadMerchantsView: mocks.loadMerchantsView,
}));
vi.mock("templates/merchants/Merchants", () => ({
  MerchantsTemplate: mocks.MerchantsTemplate,
}));

import MerchantsPage from "./page";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const tagId = "00000000-0000-4000-8000-000000002001";

describe("MerchantsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadMerchantsView.mockResolvedValue({
      canManageMerchants: true,
      ledgerId,
      merchants: [],
      selectedTag: null,
      tags: [],
    });
  });

  it.each([
    ["presets-added", "presets-added"],
    ["archived", "archived"],
    ["created", "created"],
    ["updated", "updated"],
    [undefined, null],
    ["unknown", null],
  ] as const)("仅将已知保存结果传递给列表：%s", async (result, expected) => {
    const page = await MerchantsPage({
      searchParams: Promise.resolve({ result }),
    });
    expect(page.props.saveResult).toBe(expected);
  });

  it("把关键词和标签查询参数交给 Merchant loader", async () => {
    await MerchantsPage({
      searchParams: Promise.resolve({ q: " LIFE ", tagId }),
    });
    expect(mocks.loadMerchantsView).toHaveBeenCalledWith({
      keyword: " LIFE ",
      tagId,
    });
  });

  it("传递商家列表视图数据和既有显示名切换 Action，不读取错误查询参数", async () => {
    const result = await MerchantsPage({
      searchParams: Promise.resolve({ q: "LIFE" }),
    });
    const element = result as ReactElement<Record<string, unknown>>;
    expect(element.props).toMatchObject({
      loadPresetsAction: mocks.loadMerchantPresets,
      archiveAction: mocks.archiveMerchantTag,
      canManageMerchants: true,
      createAction: mocks.createMerchantTag,
      keyword: "LIFE",
      ledgerId,
      merchants: [],
      selectedTag: null,
      reorderAction: mocks.reorderMerchantTags,
      reorderMerchantsAction: mocks.reorderMerchants,
      setPreferredMerchantAliasAction: mocks.setPreferredMerchantAlias,
      tags: [],
      updateAction: mocks.updateMerchantTag,
    });
    expect(element.props).not.toHaveProperty("errorMessage");
  });
});
