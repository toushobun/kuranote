import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";

import { cardEntry, recurringLookups, rentEntry } from "../recurringFixtures";
import { RecurringEntriesTemplate } from "./RecurringEntries";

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
  it("上面是待记账，下面是全部规则", () => {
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
    const all = screen.getByRole("region", { name: "全部" });
    expect(within(all).getByText("東急住宅リース")).toBeVisible();
    expect(within(all).getByText("每月最后一个工作日")).toBeVisible();
    expect(within(all).getByText("每月 27 日 · 遇休息日顺延")).toBeVisible();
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
