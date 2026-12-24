import { describe, expect, it, vi } from "vitest";

import type { RecurringEntry } from "internal/recurring/entity/recurringEntry";
import type { RecurringAutoRepository } from "internal/recurring/repository/recurringEntryRepository";

import { runRecurringAutoEntries } from "./recurringAutoService";

const entry: RecurringEntry & { ledgerId: string } = {
  autoTime: "12:00",
  createdBy: "user-1",
  dueAction: "auto",
  enabled: true,
  generateFrom: "2026-12-01",
  id: "entry-1",
  ledgerId: "ledger-1",
  name: null,
  schedule: {
    dayOfMonth: 23,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "jp",
    holidayShift: "none",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
  },
  template: {
    accountId: "account-1",
    note: null,
    transferAmount: 1000,
    transferFeeAmount: null,
    transferTargetAccountId: "account-2",
    transferTargetAmount: null,
    type: "transfer",
  },
};

function repository(): RecurringAutoRepository {
  return {
    createTransaction: vi.fn(async () => "record-1"),
    listAutoEntries: vi.fn(async () => [entry]),
    listOccurrences: vi.fn(async () => []),
  };
}

const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };

describe("runRecurringAutoEntries", () => {
  it("到期日当天要等到设定时刻，记账时间为该时刻", async () => {
    const before = repository();
    await runRecurringAutoEntries({
      isRestDay: () => false,
      ledgerId: "ledger-1",
      logger,
      now: new Date("2026-12-23T02:59:00Z"), // 东京 11:59
      repository: before,
    });
    expect(before.listAutoEntries).toHaveBeenCalledWith("ledger-1");
    expect(before.createTransaction).not.toHaveBeenCalled();

    const after = repository();
    const summary = await runRecurringAutoEntries({
      isRestDay: () => false,
      logger,
      now: new Date("2026-12-23T03:00:00Z"), // 东京 12:00
      repository: after,
    });
    expect(summary).toEqual({ created: 1, failed: 0 });
    expect(after.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        dueDate: "2026-12-23",
        transactionAt: "2026-12-23T12:00:00+09:00",
      }),
    );
  });
});
