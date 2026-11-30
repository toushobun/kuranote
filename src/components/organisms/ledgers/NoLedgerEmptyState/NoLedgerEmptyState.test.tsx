import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { noLedgerMessages } from "config/noLedgerMessages";
import { createLedgerSetupWizardLauncherActionMocks } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardTestUtils";
import type { LedgerSetupInProgressSummary } from "types/ledgers";

import { NoLedgerEmptyState } from "./NoLedgerEmptyState";

vi.mock(
  "organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher",
  () => ({
    LedgerSetupWizardLauncher: () => null,
  }),
);

afterEach(cleanup);

describe("NoLedgerEmptyState", () => {
  it.each<{
    setupInProgress: LedgerSetupInProgressSummary | null;
    label: string;
    intent: "create" | "resume";
  }>([
    { setupInProgress: null, label: "创建账本", intent: "create" },
    {
      setupInProgress: { id: "draft-1", name: "家庭账本", step: 2 },
      label: "继续创建",
      intent: "resume",
    },
  ])("显示$label按钮并以$intent意图打开向导", (testCase) => {
    const { setupInProgress, label, intent } = testCase;
    const openWizard = vi.fn();

    render(
      <NoLedgerEmptyState
        description={noLedgerMessages.pages.accounts.description}
        launcher={{
          cancel: vi.fn(),
          closeWizard: vi.fn(),
          openWizard,
          retry: vi.fn(),
          state: { status: "closed" },
          wizardActions: createLedgerSetupWizardLauncherActionMocks().wizard,
        }}
        setupInProgress={setupInProgress}
      />,
    );

    expect(screen.getByText(noLedgerMessages.title)).toBeInTheDocument();
    expect(
      screen.getByText(noLedgerMessages.pages.accounts.description),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(openWizard).toHaveBeenCalledExactlyOnceWith(intent);
  });
});
