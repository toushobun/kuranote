import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";

import { UserThemeProvider } from "theme/UserThemeProvider";

import AccountEditLoading from "./loading";

function renderLoading() {
  return render(
    <UserThemeProvider>
      <AccountEditLoading />
    </UserThemeProvider>,
  );
}

describe("AccountEditLoading", () => {
  it("显示编辑账户页的加载状态", () => {
    renderLoading();

    expect(
      screen.getByRole("status", {
        name: translate("account.form.editLoading"),
      }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("返回按钮与标题直接显示真实内容", () => {
    renderLoading();

    expect(
      screen.getByRole("link", {
        name: translate("account.form.backToAccounts"),
      }),
    ).toHaveAttribute("href", routePaths.accounts);
    expect(
      screen.getByRole("heading", {
        name: translate("account.form.editTitle"),
      }),
    ).toBeInTheDocument();
  });

  it("删除、取消、保存修改直接显示，读取完成前不能点", () => {
    renderLoading();

    for (const label of [
      translate("account.form.archive"),
      translate("account.form.cancel"),
      translate("account.form.saveChanges"),
    ]) {
      expect(screen.getByText(label).closest("[inert]")).not.toBeNull();
    }
  });
});
