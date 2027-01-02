import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  DashboardTemplate: vi.fn(() => null),
  launcherActions: { loadWizard: vi.fn(), wizard: {} },
  loadDashboardView: vi.fn(),
  loadHomeGreetingContext: vi.fn(),
  loadLedgerSetupInProgressSummary: vi.fn(),
  loadRecurringReminders: vi.fn(),
  voidTransactions: vi.fn(),
}));

vi.mock("internal/statistics/adapter/next/loadStatisticsViews", () => ({
  loadDashboardView: mocks.loadDashboardView,
}));
vi.mock("internal/user/adapter/next/loadHomeGreetingContext", () => ({
  loadHomeGreetingContext: mocks.loadHomeGreetingContext,
}));
vi.mock("internal/recurring/adapter/next/loadRecurringReminders", () => ({
  loadRecurringReminders: mocks.loadRecurringReminders,
}));
vi.mock("internal/ledger/adapter/next/loadLedgerSetupWizard", () => ({
  loadLedgerSetupInProgressSummary: mocks.loadLedgerSetupInProgressSummary,
}));
vi.mock(
  "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions",
  () => ({
    ledgerSetupWizardLauncherActions: mocks.launcherActions,
  }),
);
vi.mock("internal/transaction/adapter/next/actions", () => ({
  voidTransactions: mocks.voidTransactions,
}));
vi.mock("templates/dashboard/DashboardCachedPage", () => ({
  DashboardCachedView: mocks.DashboardTemplate,
}));

import DashboardPage from "./page";

type CachedViewProps = {
  cacheable: boolean;
  data: Record<string, unknown>;
  staticProps: Record<string, unknown>;
};

const greeting = {
  enabled: true,
  firstEntryAt: null,
  holidays: [],
  lastEntryAt: null,
};

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadHomeGreetingContext.mockResolvedValue(greeting);
    mocks.loadRecurringReminders.mockResolvedValue([]);
    mocks.loadLedgerSetupInProgressSummary.mockResolvedValue({
      name: "我们家",
      step: 2,
    });
  });

  it("没有已完成账本时读取创建中账本并传给首页", async () => {
    const data = { hasLedger: false };
    mocks.loadDashboardView.mockResolvedValue(data);

    const element = (await DashboardPage()) as ReactElement<CachedViewProps>;

    expect(mocks.loadLedgerSetupInProgressSummary).toHaveBeenCalledTimes(1);
    expect(element.props).toEqual({
      // 没有账本时不存本地缓存（#1171）。
      cacheable: false,
      data: {
        data,
        greeting,
        recurringReminders: [],
        setupInProgress: { name: "我们家", step: 2 },
      },
      staticProps: {
        deleteTransactionsAction: mocks.voidTransactions,
        setupWizardActions: mocks.launcherActions,
      },
    });
  });

  it("有已完成账本时不读取创建中账本", async () => {
    const data = { hasLedger: true };
    mocks.loadDashboardView.mockResolvedValue(data);

    const element = (await DashboardPage()) as ReactElement<CachedViewProps>;

    expect(mocks.loadLedgerSetupInProgressSummary).not.toHaveBeenCalled();
    expect(element.props.cacheable).toBe(true);
    expect(element.props.data.setupInProgress).toBeNull();
  });

  it("把到期待记的定期记账传给首页", async () => {
    const reminders = [{ entryId: "a", dueDate: "2026-12-27" }];
    mocks.loadDashboardView.mockResolvedValue({ hasLedger: true });
    mocks.loadRecurringReminders.mockResolvedValue(reminders);

    const element = (await DashboardPage()) as ReactElement<CachedViewProps>;

    expect(element.props.data.recurringReminders).toBe(reminders);
  });
});
