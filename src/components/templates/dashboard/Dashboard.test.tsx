import { translate } from "i18n/translate";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createDashboardAmountSummary,
  createDashboardRecentTransaction,
  createDashboardViewData,
  createNoLedgerDashboardViewData,
} from "@/test/mocks/dashboard";
import { createLedgerSetupWizardLauncherActionMocks } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardTestUtils";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { createLedgerSetupProgressFixture } from "test/mocks/ledgerSetup";
import type { LedgerSetupProgress } from "types/ledgers";
import { designTokens, theme } from "theme/theme";

import { swipeRow } from "@/test/swipeRow";
import { peekPendingReceiptPhoto } from "utils/pendingReceiptPhoto";
import { DashboardTemplate } from "./Dashboard";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}));

function renderDashboard(
  props: Partial<ComponentProps<typeof DashboardTemplate>> = {},
  progress: LedgerSetupProgress | null = null,
) {
  const setupWizardActions =
    createLedgerSetupWizardLauncherActionMocks(progress);
  const view = render(
    <ThemeProvider theme={theme}>
      <ConfirmDialogTestProviders>
        <DashboardTemplate
          data={createDashboardViewData()}
          setupWizardActions={setupWizardActions}
          {...props}
        />
      </ConfirmDialogTestProviders>
    </ThemeProvider>,
  );

  return { ...view, setupWizardActions };
}

describe("DashboardTemplate", () => {
  it("有待记账的定期记账时，本月汇总下方显示待记账，定期记账入口显示笔数", () => {
    renderDashboard({
      recurringReminders: [
        {
          amount: null,
          avatar: {
            iconUrl: null,
            kind: "merchant",
            name: "電力",
            toneKey: "e",
          },
          currency: "JPY",
          dueDate: "2026-12-27",
          entryId: "00000000-0000-4000-8000-000000000001",
          method: "merchant",
          title: "电费",
        },
      ],
    });
    const reminders = screen.getByRole("region", { name: "待记账" });
    expect(reminders).toHaveTextContent("电费");
    const [headerLink, recurringLink] = screen.getAllByRole("link", {
      name: "定期记账",
    });
    expect(headerLink).toHaveAttribute("href", "/recurring");
    expect(within(recurringLink).getByText("1")).toBeVisible();
    expect(
      recurringLink.compareDocumentPosition(reminders) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
  });

  it("没有待记账时不显示待记账，也没有笔数", () => {
    renderDashboard();
    expect(screen.queryByRole("region", { name: "待记账" })).toBeNull();
    expect(
      screen.getByRole("link", { name: /^定期记账$/ }),
    ).toBeInTheDocument();
  });

  it("首页账户显示账户类型图标，快捷操作图标使用共通小圆角", () => {
    renderDashboard();

    const accountIcon = screen.getByText("现金钱包").previousElementSibling;
    // 图标外面包着待记账笔数的角标。
    const quickActionIcon =
      screen.getByText("定期记账").previousElementSibling?.firstElementChild;

    expect(accountIcon).toHaveAttribute("data-account-type", "cash");
    expect(getComputedStyle(quickActionIcon as Element).borderRadius).toBe(
      `${designTokens.radius.sm}px`,
    );
  });

  it("显示首页手账模块", () => {
    renderDashboard();

    expect(screen.getByText("今天也来记一笔吧")).toBeInTheDocument();
    expect(screen.getByText("本月收入")).toBeInTheDocument();
    expect(screen.getByText("本月支出")).toBeInTheDocument();
    expect(screen.getByText("账户余额")).toBeInTheDocument();
    expect(screen.getByText("现金钱包")).toBeInTheDocument();
    expect(screen.getByText("定期记账")).toBeInTheDocument();
    expect(screen.getByText("拍照记账")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /再记一笔/ })).toHaveAttribute(
      "href",
      "/repeat",
    );
    expect(screen.getAllByText("敬请期待")).toHaveLength(1);
    expect(screen.getByText("近期记录")).toBeInTheDocument();
    expect(screen.getByText("还没有记账记录。")).toBeInTheDocument();
  });

  it("近期记录和明细列表一样可以左滑复制、删除（#1387）", () => {
    renderDashboard({
      data: createDashboardViewData({
        recentTransactions: [createDashboardRecentTransaction({ id: "r-1" })],
      }),
      deleteTransactionsAction: vi.fn(),
    });

    swipeRow(screen.getByRole("link", { name: /便利店/ }), 300, 100);

    expect(screen.getByRole("link", { name: "复制" })).toHaveAttribute(
      "href",
      "/transactions/new?copyFrom=r-1&returnTo=%2Fdashboard",
    );
    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
  });

  it("拍照记账选好照片后带着照片打开记一笔（#1420）", () => {
    const { container } = renderDashboard();
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input.closest("label")).toHaveTextContent("拍照记账");
    const file = new File(["receipt"], "receipt.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(peekPendingReceiptPhoto()).toBe(file);
    expect(push).toHaveBeenCalledWith(
      "/transactions/new?returnTo=%2Fdashboard",
    );
  });

  it("首页合计显示已换算金额，不显示按记录汇率换算说明", () => {
    renderDashboard({
      data: createDashboardViewData({
        monthSummary: createDashboardAmountSummary({
          balance: "-200",
          expense: "200",
          income: "0",
        }),
      }),
    });

    expect(screen.getByText("¥200")).toBeInTheDocument();
    expect(screen.queryByText(/按记录当天/)).not.toBeInTheDocument();
  });

  it("首页缺少汇率时仍显示未换算记录数量", () => {
    renderDashboard({
      data: createDashboardViewData({
        monthSummary: createDashboardAmountSummary({ missingRateCount: 2 }),
      }),
    });

    expect(screen.getByText("有 2 笔外币记录暂无汇率")).toBeInTheDocument();
  });

  it("显示首页顶部猫咪插画头图装饰层", () => {
    const { container } = renderDashboard();

    expect(
      screen.getByTestId("dashboard-fullscreen-frame"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("dashboard-hero-illustration"),
    ).toBeInTheDocument();
    // 头图是背景图层，页面里的 img 只有账户类型图标
    expect(
      container.querySelectorAll("img:not([data-account-type])"),
    ).toHaveLength(0);
  });

  it("按照指定顺序展示首页模块", () => {
    const { container } = renderDashboard();

    const content = container.textContent ?? "";
    const labels = [
      "今天也来记一笔吧",
      "本月收入",
      "账户余额",
      "定期记账",
      "近期记录",
    ];
    const positions = labels.map((label) => content.indexOf(label));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("无账本时按真实首页结构显示创建引导", () => {
    const { setupWizardActions } = renderDashboard({
      data: createNoLedgerDashboardViewData(),
    });

    expect(screen.getByText("先创建你的第一个账本")).toBeInTheDocument();
    expect(screen.getByText("创建账本后，就可以开始了")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.getByText("等待创建账本")).toBeInTheDocument();
    expect(
      screen.getByText("还没有账本，暂时无法显示账户余额"),
    ).toBeInTheDocument();
    const createLedgerButton = screen.getByRole("button", {
      name: "创建第一个账本",
    });
    expect(getComputedStyle(createLedgerButton).borderRadius).toBe(
      `${designTokens.radius.lg}px`,
    );
    expect(
      screen.queryByRole("region", { name: /还没创建完/ }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("需先创建账本")).toHaveLength(4);
    expect(screen.queryByRole("link", { name: "查看全部" })).toBeNull();
    expect(
      screen.getByText("创建账本后，你的近期记录会显示在这里"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("dashboard-no-ledger-account-illustration-slot"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("dashboard-no-ledger-recent-illustration-slot"),
    ).toBeInTheDocument();

    // 「创建第一个账本」打开创建账本向导。
    fireEvent.click(createLedgerButton);
    expect(setupWizardActions.loadWizard).toHaveBeenCalledTimes(1);
  });

  it("无已完成账本且有创建中账本时显示继续创建卡片与新的欢迎语", async () => {
    const { container, setupWizardActions } = renderDashboard(
      {
        data: createNoLedgerDashboardViewData(),
        setupInProgress: {
          id: "00000000-0000-4000-8000-000000000001",
          name: "我们家",
          step: 2,
        },
      },
      createLedgerSetupProgressFixture({ name: "我们家", step: 2 }),
    );

    expect(screen.getByText("你的账本还差一点")).toBeInTheDocument();
    expect(screen.getByText("完成创建后，就可以开始了")).toBeInTheDocument();
    expect(screen.queryByText("先创建你的第一个账本")).not.toBeInTheDocument();

    const card = screen.getByRole("region", { name: "「我们家」还没创建完" });
    expect(within(card).getByText("进行到第 2 步 · 账户")).toBeInTheDocument();
    expect(within(card).getByText("第 2 / 6 步")).toBeInTheDocument();

    // 继续创建卡片位于欢迎区下方、其他区块上方。
    const content = container.textContent ?? "";
    const positions = [
      "你的账本还差一点",
      "「我们家」还没创建完",
      "本月收入",
      "账户余额",
    ].map((label) => content.indexOf(label));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);

    // 其余区块保持无账本空状态。
    expect(screen.getByText("等待创建账本")).toBeInTheDocument();

    // 「继续创建」：恢复该账本，不显示「还没创建完」提示。
    fireEvent.click(within(card).getByRole("button", { name: "继续创建" }));
    expect(setupWizardActions.loadWizard).toHaveBeenCalledTimes(1);
    const dialog = await screen.findByRole("dialog", { name: "创建账本" });
    expect(
      within(dialog).queryByText(translate("ledgerSetup.entry.draftNotice")),
    ).not.toBeInTheDocument();
  });

  it("有创建中账本时「创建第一个账本」打开该账本的向导并提示", async () => {
    renderDashboard(
      {
        data: createNoLedgerDashboardViewData(),
        setupInProgress: {
          id: "00000000-0000-4000-8000-000000000001",
          name: "我们家",
          step: 2,
        },
      },
      createLedgerSetupProgressFixture({ name: "我们家", step: 2 }),
    );

    fireEvent.click(screen.getByRole("button", { name: "创建第一个账本" }));

    const dialog = await screen.findByRole("dialog", { name: "创建账本" });
    expect(
      within(dialog).getByText(translate("ledgerSetup.entry.draftNotice")),
    ).toBeInTheDocument();
  });

  it("有已完成账本时不显示继续创建卡片", () => {
    renderDashboard({
      setupInProgress: {
        id: "00000000-0000-4000-8000-000000000001",
        name: "我们家",
        step: 2,
      },
    });

    expect(screen.getByText("今天也来记一笔吧")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: /还没创建完/ }),
    ).not.toBeInTheDocument();
  });

  describe("首页问候语", () => {
    afterEach(() => {
      vi.useRealTimers();
      window.localStorage.clear();
    });

    it("关闭问候语时显示默认语和小标题", () => {
      renderDashboard({
        greeting: {
          enabled: false,
          firstEntryAt: null,
          holidays: [],
          lastEntryAt: null,
        },
      });

      expect(screen.getByText("今天也来记一笔吧")).toBeInTheDocument();
      expect(screen.getByText("✍️")).toBeInTheDocument();
      expect(screen.getByText("每一笔小票都是生活的线索")).toBeInTheDocument();
    });

    it("节日当天显示节日问候", () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2026, 11, 25, 10));

      renderDashboard({
        greeting: {
          enabled: true,
          firstEntryAt: null,
          holidays: [
            {
              countdownDays: [],
              days: 1,
              key: "christmas",
              startDateKey: "2026-12-25",
            },
          ],
          lastEntryAt: null,
        },
      });

      expect(screen.getByText("圣诞快乐")).toBeInTheDocument();
      expect(screen.getByText("🎄")).toBeInTheDocument();
    });
  });
});
