// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  getCurrentLedgerOrRedirect: vi.fn(),
  list: vi.fn(),
}));

vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerOrRedirect: mocks.getCurrentLedgerOrRedirect,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));

import { loadMerchantsView } from "./loadMerchantsView";

const ledgerId = "00000000-0000-4000-8000-000000000032";

describe("loadMerchantsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentLedgerOrRedirect.mockResolvedValue({ id: ledgerId });
    mocks.createServerRequestDependencies.mockResolvedValue({});
    mocks.list.mockResolvedValue({
      canManageMerchants: true,
      merchants: [],
      selectedTag: null,
      tags: [],
    });
    mocks.createRequestContainer.mockReturnValue({
      merchant: { service: { list: mocks.list } },
    });
  });

  it("读取当前账本的全部商家，不按关键词或分类筛选", async () => {
    const view = await loadMerchantsView();
    expect(mocks.list).toHaveBeenCalledWith({
      keyword: "",
      ledgerId,
      tagId: null,
    });
    expect(view.ledgerId).toBe(ledgerId);
  });
});
