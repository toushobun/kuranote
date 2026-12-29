import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMerchantSpendingSummary } from "test/mocks/merchantSpending";
import type {
  TransactionGroupSummaryItem,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

import { MerchantDetailTemplate } from "./MerchantDetail";

const merchant = {
  display_name: "7-Eleven",
  icon_url: null,
  id: "m-1",
  tags: [],
};

function createGroup(key: string, label: string): TransactionGroupSummaryItem {
  return {
    id: `month:${key}`,
    key,
    label,
    summary: {
      balance: "-7880",
      currency: "JPY",
      expense: "7880",
      income: "0",
    },
    transactionCount: 6,
  };
}

const timeGroupView: TransactionTimeGroupViewData = {
  groupBy: "month",
  groups: [
    createGroup("2026-12", "2026年12月"),
    createGroup("2026-08", "2026年8月"),
  ],
  initialDateGroupsByGroupId: {},
  initialExpandedGroupId: null,
  initialNextItemOffsetByGroupId: {},
  nextOffset: null,
};

function renderDetail(
  overrides: Partial<Parameters<typeof MerchantDetailTemplate>[0]> = {},
) {
  const props = {
    backHref: "/merchants",
    canManageMerchants: true,
    loadGroupItemsAction: vi.fn(
      async (): Promise<TransactionMonthPage> => ({
        groups: [],
        nextOffset: null,
      }),
    ),
    loadMoreGroupsAction: vi.fn(async () => ({
      groupBy: "month" as const,
      groups: [],
      nextOffset: null,
    })),
    loadSummaryAction: vi.fn(async (year: number) =>
      createMerchantSpendingSummary({ year }),
    ),
    merchant,
    summary: createMerchantSpendingSummary(),
    timeGroupView,
    ...overrides,
  };
  render(<MerchantDetailTemplate {...props} />);
  return props;
}

describe("MerchantDetailTemplate", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    );
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("能管理商家时首卡显示编辑铅笔，编辑后回到详情页", () => {
    renderDetail();

    expect(screen.getByRole("link", { name: "编辑7-Eleven" })).toHaveAttribute(
      "href",
      "/merchants/m-1/edit?returnTo=%2Fmerchants%2Fm-1",
    );
    expect(screen.getByRole("link", { name: "返回" })).toHaveAttribute(
      "href",
      "/merchants",
    );
  });

  it("普通成员不显示编辑铅笔", () => {
    renderDetail({ canManageMerchants: false });

    expect(
      screen.queryByRole("link", { name: "编辑7-Eleven" }),
    ).not.toBeInTheDocument();
  });

  it("点柱子展开明细里的那个月", async () => {
    const { loadGroupItemsAction } = renderDetail();

    fireEvent.click(screen.getByRole("button", { name: "8月 ¥13,260" }));

    await vi.waitFor(() =>
      expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-08", 0),
    );
  });

  it("切换年份时读取那一年的汇总", async () => {
    const { loadSummaryAction } = renderDetail();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "上一年" }));
    });

    expect(loadSummaryAction).toHaveBeenCalledWith(2025);
  });
});
