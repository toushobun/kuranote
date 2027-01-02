import { describe, expect, it } from "vitest";

import {
  cardEntry,
  recurringLookups,
  rentEntry,
} from "templates/recurring/recurringFixtures";

import {
  listRecurringPendingItems,
  toRecurringReminders,
} from "./recurringPending";

const rentPending = {
  ...rentEntry,
  pendingDates: ["2026-12-30", "2026-11-30"],
};

describe("recurringPending", () => {
  it("待记账按到期日从早到晚排", () => {
    expect(
      listRecurringPendingItems([rentPending, cardEntry]).map(
        (item) => `${item.entry.id}:${item.dueDate}`,
      ),
    ).toEqual([
      `${rentEntry.id}:2026-11-30`,
      `${cardEntry.id}:2026-12-28`,
      `${rentEntry.id}:2026-12-30`,
    ]);
  });

  it("首页一行：有名称用名称，转账用账户，内容没填完整时金额为 null", () => {
    const incomplete = {
      ...rentPending,
      pendingDates: ["2026-12-30"],
      template: {
        ...rentEntry.template,
        items: [{ amount: null, categoryId: null, specialStatus: null }],
      },
    } as typeof rentEntry;
    const [card, rent] = toRecurringReminders(
      [incomplete, cardEntry],
      recurringLookups,
    );
    expect(card).toMatchObject({
      amount: 52300,
      dueDate: "2026-12-28",
      method: "transfer",
      title: "三井住友银行 → 三井住友卡",
    });
    expect(rent).toMatchObject({
      amount: null,
      dueDate: "2026-12-30",
      method: "merchant",
      title: "房租",
    });
  });
});
