import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { accountFormMessages } from "config/accountMessages";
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
      screen.getByRole("status", { name: accountFormMessages.editLoading }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("返回按钮与标题直接显示真实内容", () => {
    renderLoading();

    expect(
      screen.getByRole("link", { name: accountFormMessages.backToAccounts }),
    ).toHaveAttribute("href", routePaths.accounts);
    expect(
      screen.getByRole("heading", { name: accountFormMessages.editTitle }),
    ).toBeInTheDocument();
  });

  it("删除、取消、保存修改直接显示，读取完成前不能点", () => {
    renderLoading();

    for (const label of [
      accountFormMessages.archive,
      accountFormMessages.cancel,
      accountFormMessages.saveChanges,
    ]) {
      expect(screen.getByText(label).closest("[inert]")).not.toBeNull();
    }
  });
});
