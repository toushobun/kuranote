import { routerMock } from "test/mocks/navigation";
import { setupGuardHistoryMock, backFromGuard } from "test/mockGuardHistory";
const guardHistory = setupGuardHistoryMock();

vi.mock("next/navigation", () => import("test/mocks/navigation"));
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import {
  accountHolderOptionsFixture,
  accountPlaceholderHolderOptionsFixture,
} from "test/mocks/accountHolders";
import { bankAccountFixture } from "test/mocks/accounts";
import type { AccountStateAction } from "types/accounts";

import { AccountEditTemplate } from "./AccountEdit";

function renderAccountEdit(
  props: Partial<ComponentProps<typeof AccountEditTemplate>> = {},
) {
  return render(
    <ConfirmDialogTestProviders>
      <AccountEditTemplate
        account={bankAccountFixture}
        archiveAccountAction={vi.fn<AccountStateAction>(async () => ({}))}
        baseCurrency="JPY"
        holderOptions={accountHolderOptionsFixture}
        placeholderHolderOptions={accountPlaceholderHolderOptionsFixture}
        updateAccountAction={vi.fn<AccountStateAction>(async () => ({}))}
        {...props}
      />
    </ConfirmDialogTestProviders>,
  );
}

describe("AccountEditTemplate", () => {
  it("显示编辑页标题、副标题与返回账户管理入口", () => {
    renderAccountEdit();

    expect(
      screen.getByRole("heading", { name: "编辑账户" }),
    ).toBeInTheDocument();
    expect(screen.getByText("修改账户信息与当前余额")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "返回账户管理" })).toHaveAttribute(
      "href",
      "/accounts",
    );
  });

  it("保存时提交账户 ID 与修改内容", async () => {
    const updateAccountAction = vi.fn<AccountStateAction>(async () => ({}));
    renderAccountEdit({ updateAccountAction });

    fireEvent.change(screen.getByLabelText(/账户名称/), {
      target: { value: "三菱UFJ" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存修改" }));

    await waitFor(() => expect(updateAccountAction).toHaveBeenCalledOnce());
    const formData = updateAccountAction.mock.calls[0]?.[1];
    expect(formData?.get("accountId")).toBe(bankAccountFixture.id);
    expect(formData?.get("name")).toBe("三菱UFJ");
  });

  it("保存失败时显示失败反馈", async () => {
    renderAccountEdit({
      updateAccountAction: vi.fn<AccountStateAction>(async () => ({
        error: "账户名称已存在。",
        errorKey: "error-1",
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "保存修改" }));

    expect(await screen.findByText("账户名称已存在。")).toBeInTheDocument();
    expect(screen.getByText("保存账户失败")).toBeInTheDocument();
  });

  it("删除需确认后才提交该账户的删除，不提交编辑表单", async () => {
    const archiveAccountAction = vi.fn<AccountStateAction>(async () => ({}));
    const updateAccountAction = vi.fn<AccountStateAction>(async () => ({}));
    renderAccountEdit({ archiveAccountAction, updateAccountAction });

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(archiveAccountAction).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "删除账户" }));

    await waitFor(() => expect(archiveAccountAction).toHaveBeenCalledOnce());
    expect(archiveAccountAction.mock.calls[0]?.[1].get("accountId")).toBe(
      bankAccountFixture.id,
    );
    expect(updateAccountAction).not.toHaveBeenCalled();
  });

  it("删除失败时留在确认弹窗内显示错误", async () => {
    renderAccountEdit({
      archiveAccountAction: vi.fn<AccountStateAction>(async () => ({
        error: "账户删除失败。",
        errorKey: "error-2",
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除账户" }));

    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "账户删除失败。",
    );
    expect(
      within(dialog).getByRole("button", { name: "删除账户" }),
    ).toBeEnabled();
  });

  it("当前余额可以用金额键盘改成负数并随表单提交", async () => {
    const updateAccountAction = vi.fn<AccountStateAction>(async () => ({}));
    renderAccountEdit({
      account: { ...bankAccountFixture, current_balance: 0 },
      updateAccountAction,
    });

    // 点当前余额唤起金额键盘：0 − 500 后确认。
    fireEvent.focus(screen.getByLabelText("当前余额"));
    for (const name of ["减", "5", "0", "0"]) {
      fireEvent.click(await screen.findByRole("button", { name }));
    }
    fireEvent.click(screen.getByRole("button", { name: "确认" }));

    await waitFor(() =>
      expect(screen.getByLabelText("当前余额")).toHaveValue("-500"),
    );
    fireEvent.click(await screen.findByRole("button", { name: "保存修改" }));

    await waitFor(() => expect(updateAccountAction).toHaveBeenCalledOnce());
    expect(updateAccountAction.mock.calls[0]?.[1].get("targetBalance")).toBe(
      "-500",
    );
  });

  it("删除处理中确认弹窗不关闭，显示删除中且不能取消", async () => {
    renderAccountEdit({
      archiveAccountAction: vi.fn<AccountStateAction>(
        () => new Promise(() => {}),
      ),
    });

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除账户" }));

    const dialog = screen.getByRole("dialog");
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "删除中…" }),
      ).toHaveAttribute("aria-busy", "true"),
    );
    expect(within(dialog).getByRole("button", { name: "取消" })).toBeDisabled();
  });

  describe("未保存离开确认", () => {
    function changeName(value: string) {
      fireEvent.change(screen.getByLabelText(/账户名称/), {
        target: { value },
      });
    }

    it.each(["返回账户管理", "取消"])(
      "有修改时点「%s」先弹确认，放弃修改回到原本要去的页面",
      async (name) => {
        renderAccountEdit();
        changeName("三菱UFJ");

        fireEvent.click(screen.getByRole("link", { name }));

        expect(await screen.findByText("尚未保存")).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: "放弃修改" }),
        ).toBeInTheDocument();
      },
    );

    it("继续编辑关闭确认并保留输入", async () => {
      renderAccountEdit();
      changeName("三菱UFJ");
      fireEvent.click(screen.getByRole("link", { name: "取消" }));

      fireEvent.click(await screen.findByRole("button", { name: "继续编辑" }));

      await waitFor(() => expect(screen.queryByText("尚未保存")).toBeNull());
      expect(screen.getByLabelText(/账户名称/)).toHaveValue("三菱UFJ");
    });

    it("在确认里点保存会提交编辑表单", async () => {
      const updateAccountAction = vi.fn<AccountStateAction>(async () => ({}));
      renderAccountEdit({ updateAccountAction });
      changeName("三菱UFJ");
      fireEvent.click(screen.getByRole("link", { name: "取消" }));

      fireEvent.click(
        await screen.findByRole("button", { name: "保存并退出" }),
      );

      await waitFor(() => expect(updateAccountAction).toHaveBeenCalledOnce());
      expect(updateAccountAction.mock.calls[0]?.[1].get("name")).toBe(
        "三菱UFJ",
      );
    });

    it("点页面外的链接（例如底部导航）也先弹确认", async () => {
      render(<a href="/dashboard">首页</a>);
      renderAccountEdit();
      changeName("三菱UFJ");

      fireEvent.click(screen.getByRole("link", { name: "首页" }));

      expect(await screen.findByText("尚未保存")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "放弃修改" }),
      ).toBeInTheDocument();
    });

    it("余额无效时在确认里点保存也不会提交", async () => {
      const updateAccountAction = vi.fn<AccountStateAction>(async () => ({}));
      renderAccountEdit({ updateAccountAction });
      fireEvent.change(screen.getByLabelText("当前余额"), {
        target: { value: "12.345" },
      });
      fireEvent.click(screen.getByRole("link", { name: "取消" }));

      fireEvent.click(
        await screen.findByRole("button", { name: "保存并退出" }),
      );

      await waitFor(() => expect(screen.queryByText("尚未保存")).toBeNull());
      expect(updateAccountAction).not.toHaveBeenCalled();
      expect(
        screen.getByText("请输入最多两位小数的有效余额。"),
      ).toBeInTheDocument();
    });

    it("余额改回原值后，动过的余额和备注仍算修改", () => {
      renderAccountEdit();
      const balance = screen.getByLabelText("当前余额");
      fireEvent.change(balance, { target: { value: "90000" } });
      fireEvent.change(screen.getByLabelText("余额调整备注"), {
        target: { value: "对账" },
      });
      fireEvent.change(balance, { target: { value: "85000" } });

      fireEvent.click(screen.getByRole("link", { name: "取消" }));

      expect(screen.getByText("尚未保存")).toBeInTheDocument();
    });

    it("没有修改时直接离开；改过再改回原值仍要确认", () => {
      renderAccountEdit();
      fireEvent.click(screen.getByRole("link", { name: "取消" }));
      expect(screen.queryByText("尚未保存")).toBeNull();

      changeName("三菱UFJ");
      changeName(bankAccountFixture.name);
      fireEvent.click(screen.getByRole("link", { name: "取消" }));
      expect(screen.getByText("尚未保存")).toBeInTheDocument();
    });
  });
  it("真实编辑账户后退先关闭金额键盘，再确认页面，滚动与表单不变", async () => {
    routerMock.push.mockClear();
    renderAccountEdit();
    const name = screen.getByLabelText(/账户名称/);
    const form = name.closest("form");
    fireEvent.change(name, { target: { value: "修改账户" } });
    window.scrollTo(0, 2000);
    fireEvent.focus(screen.getByLabelText("当前余额"));
    const keypad = await screen.findByLabelText("金额计算器");
    await backFromGuard();
    await waitFor(() =>
      expect(screen.queryByLabelText("金额计算器")).toBeNull(),
    );
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    await backFromGuard();
    fireEvent.click(await screen.findByRole("button", { name: "继续编辑" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull(),
    );
    expect(screen.getByLabelText(/账户名称/)).toBe(name);
    expect(name.closest("form")).toBe(form);
    expect(name).toHaveValue("修改账户");
    expect(keypad).not.toBeInTheDocument();
    expect(window.scrollY).toBe(2000);
    expect(window.history.pushState).toHaveBeenCalledOnce();
    await backFromGuard();
    fireEvent.click(await screen.findByRole("button", { name: "放弃修改" }));
    await waitFor(() => expect(guardHistory().index()).toBe(0));
    expect(window.history.back).toHaveBeenCalledTimes(4);
    expect(routerMock.push).not.toHaveBeenCalled();
  });
});
