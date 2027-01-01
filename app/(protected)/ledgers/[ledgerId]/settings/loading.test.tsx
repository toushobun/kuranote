import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";

import LedgerSettingsLoadingPage from "./loading";

describe("LedgerSettingsLoadingPage", () => {
  it("显示账本设置自己的加载骨架，而不是账本管理的骨架", () => {
    render(<LedgerSettingsLoadingPage />);

    expect(
      screen.getByRole("status", {
        name: translate("ledger.settingsPage.loading"),
      }),
    ).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("heading", {
        name: translate("ledger.settingsPage.title"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: translate("ledger.page.title") }),
    ).not.toBeInTheDocument();
  });

  it("返回按钮直接显示真实内容", () => {
    render(<LedgerSettingsLoadingPage />);

    expect(
      screen.getByRole("link", {
        name: translate("ledger.settingsPage.backToLedgers"),
      }),
    ).toHaveAttribute("href", routePaths.ledgers);
  });
});
