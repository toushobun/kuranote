import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { type ComponentProps, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadLedgerDeletionImpactWith } from "test/ledgerDeletion";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { setupGuardHistoryMock } from "test/mockGuardHistory";
import type { LedgerSettingsView } from "types/ledgers";

import { LedgerSettingsTemplate } from "./LedgerSettings";

const routerReplaceMock = vi.hoisted(() => vi.fn());
setupGuardHistoryMock();
const inviteAction = vi.fn(async () => ({}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: routerReplaceMock }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  document.documentElement.removeAttribute("data-user-theme");
  window.history.replaceState(null, "", "/");
});

function renderWithUserTheme(children: ReactNode) {
  return render(children, { wrapper: ConfirmDialogTestProviders });
}

const ownerUserId = "00000000-0000-4000-8000-000000000031";
const memberUserId = "00000000-0000-4000-8000-000000000034";

const view: LedgerSettingsView = {
  canEditLedger: true,
  currentUser: {
    displayColor: "amber",
    displayName: "DENG SONGWEN",
    userId: ownerUserId,
  },
  ledger: {
    baseCurrency: "JPY",
    currentUserRole: "owner",
    id: "00000000-0000-4000-8000-000000000032",
    isCurrent: true,
    name: "家庭账本",
  },
  members: [
    {
      avatarUrl: null,
      displayColor: "amber",
      displayName: "DENG SONGWEN",
      email: "songwen@example.com",
      role: "owner",
      userId: ownerUserId,
    },
    {
      avatarUrl: null,
      displayColor: "sakura",
      displayName: "配偶",
      email: null,
      role: "member",
      userId: memberUserId,
    },
  ],
  pendingInvites: [],
  placeholderMembers: [],
};

function renderSettings(
  props: Partial<ComponentProps<typeof LedgerSettingsTemplate>> = {},
) {
  return renderWithUserTheme(
    <LedgerSettingsTemplate
      {...view}
      errorMessage={null}
      inviteAction={inviteAction}
      updateLedgerSettingsAction={vi.fn(async () => {})}
      {...props}
    />,
  );
}

function submittedFields(action: ReturnType<typeof vi.fn>) {
  const data = action.mock.calls[0]?.[0] as FormData;
  return Object.fromEntries(data.entries());
}

describe("LedgerSettingsTemplate", () => {
  it("顶部显示账本名称、成员数、货币与使用中", () => {
    renderSettings();

    expect(
      screen.getByRole("heading", { name: "账本设置" }),
    ).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "家庭账本" });
    expect(
      within(summary).getByRole("heading", { name: "家庭账本" }),
    ).toBeInTheDocument();
    expect(within(summary).getByText("成员 2 人 · JPY")).toBeInTheDocument();
    expect(within(summary).getByText("使用中")).toBeInTheDocument();
  });

  it("显示基础信息、记账功能和成员列表，不显示整页保存栏", () => {
    renderSettings();

    expect(
      screen.getByRole("button", { name: /账本名称.*家庭账本/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /默认货币.*JPY 日元/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "明细特殊状态" }),
    ).not.toBeChecked();
    expect(screen.getByRole("button", { name: /DENG SONGWEN/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /配偶.*成员/ })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "保存修改" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "取消" }),
    ).not.toBeInTheDocument();
  });

  it("修改账本名称后立即保存全部账本字段", async () => {
    const action = vi.fn(async () => ({ success: "ok" }));
    renderSettings({ updateLedgerSettingsAction: action });

    fireEvent.click(screen.getByRole("button", { name: /账本名称/ }));
    const dialog = screen.getByRole("dialog", { name: "账本名称" });
    fireEvent.change(within(dialog).getByLabelText("账本名称"), {
      target: { value: "  新家  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "账本名称" }),
      ).not.toBeInTheDocument(),
    );
    expect(submittedFields(action)).toEqual({
      baseCurrency: "JPY",
      intent: "ledger",
      ledgerId: view.ledger.id,
      ledgerName: "新家",
      multiAccountPaymentEnabled: "false",
      transactionItemSpecialStatusEnabled: "false",
    });
    expect(screen.getByRole("heading", { name: "新家" })).toBeInTheDocument();
    expect(screen.getByText("保存成功")).toBeInTheDocument();
  });

  it("账本名称没有变化时不能保存", () => {
    renderSettings();

    fireEvent.click(screen.getByRole("button", { name: /账本名称/ }));

    expect(
      within(screen.getByRole("dialog", { name: "账本名称" })).getByRole(
        "button",
        { name: "保存" },
      ),
    ).toBeDisabled();
  });

  it("拨动开关先确认，确认后保存，失败时恢复原值", async () => {
    let fail: (result: { error: string }) => void = () => {};
    const action = vi.fn(
      () =>
        new Promise<{ error: string }>((resolve) => {
          fail = resolve;
        }),
    );
    renderSettings({
      ledger: { ...view.ledger, multiAccountPaymentEnabled: true },
      updateLedgerSettingsAction: action,
    });
    const toggle = screen.getByRole("switch", { name: "多账户付款" });

    expect(toggle).toBeChecked();
    fireEvent.click(toggle);

    // 弹窗期间开关不动，也还没有保存。
    expect(toggle).toBeChecked();
    expect(
      screen.getByRole("heading", { name: "关闭多账户付款？" }),
    ).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    await waitFor(() => expect(toggle).not.toBeChecked());
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(submittedFields(action)).toMatchObject({
      multiAccountPaymentEnabled: "false",
    });
    fail({ error: "失败" });
    await waitFor(() => expect(toggle).toBeChecked());
  });

  it("拨动开关确认后保持新值", async () => {
    const action = vi.fn(async () => ({ success: "ok" }));
    renderSettings({ updateLedgerSettingsAction: action });
    const toggle = screen.getByRole("switch", { name: "明细特殊状态" });

    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "开启" }));

    await waitFor(() => expect(toggle).toBeChecked());
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(toggle).toBeChecked();
    expect(submittedFields(action)).toMatchObject({
      transactionItemSpecialStatusEnabled: "true",
    });
  });

  it("拨动开关后取消则开关不变，不保存", async () => {
    const action = vi.fn(async () => ({ success: "ok" }));
    renderSettings({ updateLedgerSettingsAction: action });
    const toggle = screen.getByRole("switch", { name: "明细特殊状态" });

    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(action).not.toHaveBeenCalled();
  });

  it("开启明细特殊状态时显示可用的状态标签", () => {
    const { unmount } = renderSettings();
    expect(screen.queryByText("待退款")).not.toBeInTheDocument();
    unmount();

    renderSettings({
      ledger: { ...view.ledger, transactionItemSpecialStatusEnabled: true },
    });
    expect(screen.getByText("待退款")).toBeVisible();
    expect(screen.getByText("已退款")).toBeVisible();
  });

  it("关闭多账户付款被拒绝时显示保存失败原因", () => {
    const message =
      "账本内仍有使用多个账户的记录，请先把这些记录改为单个账户后再关闭该功能。";
    renderSettings({
      errorKey: "multi-account-payment-has-records",
      errorMessage: message,
      ledger: { ...view.ledger, multiAccountPaymentEnabled: true },
    });

    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("没有修改权限时只显示值，开关不可用，也没有邀请入口", () => {
    renderSettings({ canEditLedger: false });

    expect(
      screen.queryByRole("button", { name: /账本名称/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("JPY 日元")).toBeVisible();
    expect(screen.getByRole("switch", { name: "明细特殊状态" })).toBeDisabled();
    expect(screen.getByRole("switch", { name: "多账户付款" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /邀请成员/ }),
    ).not.toBeInTheDocument();
  });

  it("点击成员后显示成员设置弹窗", () => {
    renderWithUserTheme(
      <LedgerSettingsTemplate
        {...view}
        errorMessage={null}
        inviteAction={inviteAction}
        updateLedgerSettingsAction={vi.fn(async () => {})}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /配偶/ }));

    expect(
      screen.getByRole("heading", { name: "成员设置" }),
    ).toBeInTheDocument();
    expectFirstVisibleStackChildHasNoTopMargin(
      document
        .querySelector('input[name="intent"][value="member"]')
        ?.closest("form"),
    );
    expect(screen.getByLabelText("当前账本昵称")).toHaveValue("配偶");
    expect(screen.getByLabelText("粉樱")).toBeChecked();
    const colorGroup = screen.getByRole("radiogroup", {
      name: "当前账本个性色",
    });

    within(colorGroup)
      .getAllByRole("radio")
      .forEach((radio) => {
        expect(radio).toHaveAttribute("name", "memberDisplayColorOption");
      });
    expect(screen.getByText("成员权限")).toBeInTheDocument();
  });

  it("普通成员打开其他成员设置时不能编辑个性色", () => {
    renderWithUserTheme(
      <LedgerSettingsTemplate
        {...view}
        canEditLedger={false}
        errorMessage={null}
        inviteAction={inviteAction}
        updateLedgerSettingsAction={vi.fn(async () => {})}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /配偶/ }));

    expect(screen.getByLabelText("粉樱")).toBeDisabled();
    expect(screen.getByRole("button", { name: "保存修改" })).toBeDisabled();
  });

  it("普通成员可以编辑自己的当前账本昵称和个性色，但不能编辑权限", () => {
    const memberView: LedgerSettingsView = {
      ...view,
      currentUser: {
        displayColor: "sakura",
        displayName: "配偶",
        userId: memberUserId,
      },
    };

    renderWithUserTheme(
      <LedgerSettingsTemplate
        {...memberView}
        canEditLedger={false}
        errorMessage={null}
        inviteAction={inviteAction}
        updateLedgerSettingsAction={vi.fn(async () => {})}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /配偶/ }));

    expect(screen.getByLabelText("当前账本昵称")).not.toBeDisabled();
    expect(screen.getByLabelText("粉樱")).not.toBeDisabled();
    expect(screen.getByLabelText("成员权限")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "保存修改" })).toBeEnabled();
  });

  it("传入错误信息时显示失败反馈", () => {
    renderWithUserTheme(
      <LedgerSettingsTemplate
        {...view}
        errorKey="error-key-1"
        errorMessage="账本设置保存失败。"
        inviteAction={inviteAction}
        updateLedgerSettingsAction={vi.fn(async () => {})}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("账本设置保存失败。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(routerReplaceMock).not.toHaveBeenCalled();
  });

  describe("待邀请成员", () => {
    const placeholderMembers = [{ displayName: "奶奶", id: "placeholder-1" }];
    const placeholderMemberActions = {
      delete: vi.fn(async () => ({})),
      rename: vi.fn(async () => ({})),
    };

    it("管理者在成员区块看到待邀请成员与唯一的邀请成员入口，且占位不打开成员设置", () => {
      renderWithUserTheme(
        <LedgerSettingsTemplate
          {...view}
          errorMessage={null}
          inviteAction={inviteAction}
          placeholderMemberActions={placeholderMemberActions}
          placeholderMembers={placeholderMembers}
          updateLedgerSettingsAction={vi.fn(async () => {})}
        />,
      );

      expect(screen.getAllByRole("button", { name: "邀请成员" })).toHaveLength(
        1,
      );
      expect(
        screen.queryByRole("button", { name: /添加待邀请成员/ }),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "奶奶，未生成链接" }));

      expect(screen.queryByText("成员设置")).not.toBeInTheDocument();
      expect(screen.getByLabelText(/修改名字/)).toHaveValue("奶奶");
    });

    it("普通成员只看到待邀请", () => {
      renderWithUserTheme(
        <LedgerSettingsTemplate
          {...view}
          canEditLedger={false}
          errorMessage={null}
          inviteAction={inviteAction}
          placeholderMembers={placeholderMembers}
          updateLedgerSettingsAction={vi.fn(async () => {})}
        />,
      );

      expect(
        screen.getByRole("button", { name: "奶奶，待邀请" }),
      ).toBeVisible();
    });
  });
});

describe("LedgerSettingsTemplate 删除账本", () => {
  it.each(["owner", "admin", "member", "viewer"] as const)(
    "仅 owner 显示删除账本：%s",
    (role) => {
      renderWithUserTheme(
        <LedgerSettingsTemplate
          {...view}
          ledger={{ ...view.ledger, currentUserRole: role }}
          loadDeletionImpactAction={loadLedgerDeletionImpactWith()}
          deleteLedgerAction={async () => ({})}
          errorMessage={null}
          inviteAction={inviteAction}
          updateLedgerSettingsAction={async () => {}}
        />,
      );
      expect(Boolean(screen.queryByRole("button", { name: "删除账本" }))).toBe(
        role === "owner",
      );
    },
  );
});
