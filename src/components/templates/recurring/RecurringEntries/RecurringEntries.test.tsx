import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { navigationLocationMock, routerMock } from "test/mocks/navigation";

import { cardEntry, recurringLookups, rentEntry } from "../recurringFixtures";
import { RecurringEntriesTemplate } from "./RecurringEntries";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

function renderList(skipAction = vi.fn(async () => ({}))) {
  render(
    <RecurringEntriesTemplate
      canWrite
      entries={[rentEntry, cardEntry]}
      lookups={recurringLookups}
      skipAction={skipAction}
    />,
    { wrapper: ConfirmDialogTestProviders },
  );
  return skipAction;
}

describe("RecurringEntriesTemplate", () => {
  it("上面是待记账，下面按自动记下、提醒我记账分开", () => {
    renderList();
    const pending = screen.getByRole("region", { name: "待记账" });
    expect(
      within(pending).getByText("三井住友银行 → 三井住友卡"),
    ).toBeVisible();
    expect(within(pending).getByText("12/28（周一）")).toBeVisible();
    expect(
      within(pending).getByRole("link", { name: "记一笔" }),
    ).toHaveAttribute(
      "href",
      `/transactions/new?method=transfer&recurring=${cardEntry.id}&due=2026-12-28`,
    );
    const auto = screen.getByRole("region", { name: "自动记下" });
    expect(within(auto).getByText("房租")).toBeVisible();
    expect(
      within(auto).getByText("每月最后一个工作日 · 東急住宅リース"),
    ).toBeVisible();
    const remind = screen.getByRole("region", { name: "提醒我记账" });
    expect(within(remind).getByText("三井住友银行 → 三井住友卡")).toBeVisible();
    expect(within(remind).getByText("每月 27 日 · 遇休息日顺延")).toBeVisible();
  });

  it("关掉的规则不算待记账，显示已关闭", () => {
    render(
      <RecurringEntriesTemplate
        canWrite
        entries={[{ ...cardEntry, enabled: false, pendingDates: [] }]}
        lookups={recurringLookups}
        skipAction={vi.fn()}
      />,
      { wrapper: ConfirmDialogTestProviders },
    );
    expect(screen.queryByRole("region", { name: "待记账" })).toBeNull();
    expect(screen.getByText("已关闭")).toBeVisible();
  });

  it("跳过要确认", async () => {
    const skipAction = renderList();
    await userEvent.click(screen.getByRole("button", { name: "跳过" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "跳过",
      }),
    );
    expect(skipAction).toHaveBeenCalledWith(cardEntry.id, "2026-12-28");
  });

  it("保存后回到列表时提示，并从网址去掉标记", () => {
    navigationLocationMock.pathname = "/recurring";
    navigationLocationMock.searchParams = new URLSearchParams("done=saved");
    try {
      renderList();
      expect(screen.getByText("保存成功")).toBeVisible();
      expect(routerMock.replace).toHaveBeenCalledWith("/recurring", {
        scroll: false,
      });
    } finally {
      navigationLocationMock.searchParams = new URLSearchParams();
    }
  });

  it("没有规则时显示空状态", () => {
    render(
      <RecurringEntriesTemplate
        canWrite
        entries={[]}
        lookups={recurringLookups}
        skipAction={vi.fn()}
      />,
      { wrapper: ConfirmDialogTestProviders },
    );
    expect(screen.getByText("还没有定期记账")).toBeVisible();
  });
});
