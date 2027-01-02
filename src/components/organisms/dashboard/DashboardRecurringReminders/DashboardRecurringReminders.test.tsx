import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { RecurringReminder } from "utils/recurring/recurringPending";

import { DashboardRecurringReminders } from "./DashboardRecurringReminders";

const reminder = (n: number, amount: number | null): RecurringReminder => ({
  amount,
  avatar: {
    iconUrl: null,
    kind: "merchant",
    name: `商家${n}`,
    toneKey: `${n}`,
  },
  currency: "JPY",
  dueDate: `2026-12-2${n}`,
  entryId: `00000000-0000-4000-8000-00000000000${n}`,
  method: "merchant",
  title: `定期${n}`,
});

describe("DashboardRecurringReminders", () => {
  it("没有待记账时不显示", () => {
    const { container } = render(
      <DashboardRecurringReminders reminders={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("最多显示 2 条，可直接记一笔并回到首页，其余显示还有几笔", () => {
    render(
      <DashboardRecurringReminders
        reminders={[reminder(1, null), reminder(2, 3000), reminder(3, 100)]}
      />,
    );
    const section = screen.getByRole("region", { name: "待记账" });
    expect(section).toHaveTextContent("待记账 3");
    expect(within(section).getByText("定期1")).toBeVisible();
    expect(within(section).getByText(/待输入/)).toBeVisible();
    expect(within(section).getByText(/¥3,000/)).toBeVisible();
    expect(within(section).queryByText("定期3")).toBeNull();
    const [first] = within(section).getAllByRole("link", { name: "记一笔" });
    const href = new URL(first.getAttribute("href")!, "http://x");
    expect(href.searchParams.get("returnTo")).toBe("/dashboard");
    expect(href.searchParams.get("due")).toBe("2026-12-21");
    expect(
      within(section).getByRole("link", { name: "还有 1 笔" }),
    ).toHaveAttribute("href", "/recurring");
  });
});
