import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSpendingSummary } from "test/mocks/spending";
import type {
  TransactionGroupSummaryItem,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

import { SpendingDetailTemplate } from "./SpendingDetail";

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
  overrides: Partial<Parameters<typeof SpendingDetailTemplate>[0]> = {},
) {
  const props = {
    backHref: "/merchants",
    hero: <h2>午餐</h2>,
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
      createSpendingSummary({ year }),
    ),
    summary: createSpendingSummary(),
    timeGroupView,
    ...overrides,
  };
  render(<SpendingDetailTemplate {...props} />);
  return props;
}

describe("SpendingDetailTemplate", () => {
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

  it("显示返回按钮、首卡与排行", () => {
    renderDetail({
      backHref: "/categories/c-1",
      ranking: <section aria-label="排行" />,
    });

    expect(screen.getByRole("link", { name: "返回" })).toHaveAttribute(
      "href",
      "/categories/c-1",
    );
    expect(screen.getByRole("heading", { name: "午餐" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "排行" })).toBeInTheDocument();
  });

  it("点柱子先显示金额与提示，再点一次才展开明细里的那个月", async () => {
    const { loadGroupItemsAction } = renderDetail();

    const august = screen.getByRole("button", { name: "8月 ¥13,260" });
    fireEvent.click(august);
    expect(august).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("再点一次查看明细")).toBeInTheDocument();
    expect(loadGroupItemsAction).not.toHaveBeenCalled();

    fireEvent.click(august);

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
