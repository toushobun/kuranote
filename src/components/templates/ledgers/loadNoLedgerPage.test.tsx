import { beforeEach, describe, expect, it, vi } from "vitest";

import { noLedgerMessages } from "config/noLedgerMessages";

import { NoLedgerPageTemplate } from "./NoLedgerPage";

const mocks = vi.hoisted(() => ({
  getCurrentLedgerContext: vi.fn(),
  loadLedgerSetupInProgressSummary: vi.fn(),
  wizardActions: {},
}));

vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("internal/ledger/adapter/next/loadLedgerSetupWizard", () => ({
  loadLedgerSetupInProgressSummary: mocks.loadLedgerSetupInProgressSummary,
}));
vi.mock(
  "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions",
  () => ({
    ledgerSetupWizardLauncherActions: mocks.wizardActions,
  }),
);

import { loadNoLedgerPage } from "./loadNoLedgerPage";

describe("loadNoLedgerPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("已有当前账本时不读取创建进度", async () => {
    mocks.getCurrentLedgerContext.mockResolvedValue({
      currentLedger: { id: "ledger-1" },
    });

    expect(await loadNoLedgerPage("statistics")).toBeNull();
    expect(mocks.loadLedgerSetupInProgressSummary).not.toHaveBeenCalled();
  });

  it.each([null, { id: "draft-1", name: "家庭账本", step: 2 }])(
    "没有当前账本时读取创建进度并传递向导 Action：%j",
    async (setupInProgress) => {
      mocks.getCurrentLedgerContext.mockResolvedValue({ currentLedger: null });
      mocks.loadLedgerSetupInProgressSummary.mockResolvedValue(setupInProgress);

      const page = await loadNoLedgerPage("statistics");

      expect(page?.type).toBe(NoLedgerPageTemplate);
      expect(page?.props).toEqual({
        ...noLedgerMessages.pages.statistics,
        setupInProgress,
        setupWizardActions: mocks.wizardActions,
      });
      expect(mocks.loadLedgerSetupInProgressSummary).toHaveBeenCalledOnce();
    },
  );
});
