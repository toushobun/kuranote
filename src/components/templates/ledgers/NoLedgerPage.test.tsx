import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { noLedgerMessages } from "config/noLedgerMessages";
import { createLedgerSetupWizardLauncherActionMocks } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardTestUtils";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { setupGuardHistoryMock } from "test/mockGuardHistory";

import { NoLedgerPageTemplate } from "./NoLedgerPage";

setupGuardHistoryMock();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

afterEach(cleanup);

describe("NoLedgerPageTemplate", () => {
  it("保留页面标题和返回入口，在当前页打开创建账本向导", async () => {
    const setupWizardActions = createLedgerSetupWizardLauncherActionMocks();

    render(
      <ConfirmDialogTestProviders>
        <NoLedgerPageTemplate
          {...noLedgerMessages.pages.accounts}
          setupInProgress={null}
          setupWizardActions={setupWizardActions}
        />
      </ConfirmDialogTestProviders>,
    );

    expect(
      screen.getByRole("heading", {
        name: noLedgerMessages.pages.accounts.title,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: noLedgerMessages.pages.accounts.back.label,
      }),
    ).toHaveAttribute("href", "/settings");
    expect(setupWizardActions.loadWizard).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "创建账本" }));

    expect(
      await screen.findByRole("dialog", { name: "创建账本" }),
    ).toBeInTheDocument();
    expect(setupWizardActions.loadWizard).toHaveBeenCalledOnce();
  });
});
