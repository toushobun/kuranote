import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  cardEntry,
  recurringLookups,
  rentEntry,
} from "templates/recurring/recurringFixtures";

const mocks = vi.hoisted(() => ({
  getCurrentLedgerContext: vi.fn(),
  loadNewTransactionView: vi.fn(),
  loadRecurringEntries: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("internal/recurring/adapter/next/loadRecurringViews", () => ({
  loadRecurringEntries: mocks.loadRecurringEntries,
}));
vi.mock("internal/transaction/adapter/next/loadTransactionViews", () => ({
  loadNewTransactionView: mocks.loadNewTransactionView,
}));

import { loadRecurringReminders } from "./loadRecurringReminders";

function withRole(currentUserRole: string | null) {
  mocks.getCurrentLedgerContext.mockResolvedValue({
    currentLedger: currentUserRole ? { currentUserRole, id: "ledger" } : null,
  });
}

describe("loadRecurringReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadNewTransactionView.mockResolvedValue({
      accountOptions: recurringLookups.accounts,
      categoryOptions: recurringLookups.categories,
      disabledAccountOptions: [],
      merchantOptions: recurringLookups.merchants,
    });
  });

  it("没有账本或只能查看时不读取", async () => {
    withRole(null);
    expect(await loadRecurringReminders()).toEqual([]);
    withRole("viewer");
    expect(await loadRecurringReminders()).toEqual([]);
    expect(mocks.loadRecurringEntries).not.toHaveBeenCalled();
  });

  it("没有待记账时不读取商家、账户名称", async () => {
    withRole("owner");
    mocks.loadRecurringEntries.mockResolvedValue({ entries: [rentEntry] });
    expect(await loadRecurringReminders()).toEqual([]);
    expect(mocks.loadNewTransactionView).not.toHaveBeenCalled();
  });

  it("有待记账时带上名称返回", async () => {
    withRole("owner");
    mocks.loadRecurringEntries.mockResolvedValue({
      entries: [rentEntry, cardEntry],
    });
    const reminders = await loadRecurringReminders();
    expect(reminders).toMatchObject([
      { dueDate: "2026-12-28", entryId: cardEntry.id },
    ]);
  });
});
