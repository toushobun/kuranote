import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { CSSProperties } from "react";

import {
  createDashboardRecentTransaction,
  createDashboardViewData,
  createNoLedgerDashboardViewData,
} from "@/test/mocks/dashboard";
import {
  createLedgerSetupWizardLauncherStoryActions,
  ledgerSetupWizardStoryDecorators,
} from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStoryUtils";
import { createLedgerSetupProgressFixture } from "test/mocks/ledgerSetup";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import type { UserThemeKey } from "theme/userThemeTokens";
import type { DashboardViewData } from "types/dashboard";
import type { LedgerSetupInProgressSummary } from "types/ledgers";
import type { RecurringReminder } from "utils/recurring/recurringPending";

import { DashboardTemplate } from "./Dashboard";

const dashboardData = createDashboardViewData();
const recentDashboardData = createDashboardViewData({
  recentTransactions: [
    createDashboardRecentTransaction({ id: "story-recent-1" }),
    createDashboardRecentTransaction({
      amount: "580",
      id: "story-recent-2",
      merchant_name: "咖啡店",
      note: null,
    }),
  ],
});
const noLedgerDashboardData = createNoLedgerDashboardViewData();
const setupProgress = createLedgerSetupProgressFixture({
  name: "我们家",
  step: 3,
});
const setupInProgress: LedgerSetupInProgressSummary = {
  id: "00000000-0000-4000-8000-000000000001",
  name: setupProgress.setup.name,
  step: setupProgress.setup.step,
};
const setupWizardActions = createLedgerSetupWizardLauncherStoryActions();

const recurringReminders: RecurringReminder[] = [
  ["电费", "東京電力", null, "2026-12-27"],
  ["秋爽保险", "保险", 3000, "2026-12-28"],
  ["水费", "東京都水道局", null, "2026-12-29"],
].map(([title, merchant, amount, dueDate], index) => ({
  amount: amount as number | null,
  avatar: {
    iconUrl: null,
    kind: "merchant",
    name: merchant as string,
    toneKey: merchant as string,
  },
  currency: "JPY",
  dueDate: dueDate as string,
  entryId: `00000000-0000-4000-8000-00000000010${index}`,
  method: "merchant",
  title: title as string,
}));

function renderWithTheme(
  themeKey: UserThemeKey,
  data: DashboardViewData = dashboardData,
  continueSetup: LedgerSetupInProgressSummary | null = null,
  reminders: RecurringReminder[] = [],
) {
  return function ThemedDashboardTemplate() {
    return (
      <div
        data-user-theme={themeKey}
        style={getUserThemeCssVariables(themeKey) as CSSProperties}
      >
        <DashboardTemplate
          data={data}
          recurringReminders={reminders}
          deleteTransactionsAction={storyDeleteTransactions}
          setupInProgress={continueSetup}
          setupWizardActions={
            continueSetup
              ? createLedgerSetupWizardLauncherStoryActions(setupProgress)
              : setupWizardActions
          }
        />
      </div>
    );
  };
}

// 近期记录左滑删除（#1387）立即成功。
async function storyDeleteTransactions(ids: string[]) {
  return {
    successKey: "story",
    summary: {
      deletedCount: ids.length,
      removedIds: ids,
      skipped: { accountArchived: 0, forbidden: 0, linked: 0, notFound: 0 },
    },
  };
}

const meta = {
  title: "Templates/Dashboard/DashboardTemplate",
  component: DashboardTemplate,
  args: {
    data: dashboardData,
    setupWizardActions,
  },
  // 无账本时可以打开创建账本向导。
  decorators: ledgerSetupWizardStoryDecorators,
} satisfies Meta<typeof DashboardTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "琥珀暖阳",
  render: renderWithTheme("amberWarmth"),
};

export const WithRecentTransactions: Story = {
  name: "近期记录 / 可左滑复制、删除",
  render: renderWithTheme("amberWarmth", recentDashboardData),
};

export const WithRecurringReminders: Story = {
  name: "定期记账待记账",
  render: renderWithTheme(
    "amberWarmth",
    recentDashboardData,
    null,
    recurringReminders,
  ),
};

export const LavenderDream: Story = {
  name: "薰衣草梦境",
  render: renderWithTheme("lavenderDream"),
};

export const EmeraldMorning: Story = {
  name: "翡翠晨露",
  render: renderWithTheme("emeraldMorning"),
};

export const SakuraStory: Story = {
  name: "粉樱物语",
  render: renderWithTheme("sakuraStory"),
};

export const DeepSeaStarlight: Story = {
  name: "深海星光",
  render: renderWithTheme("deepSeaStarlight"),
};

export const FlameRed: Story = {
  name: "烈焰赤红",
  render: renderWithTheme("flameRed"),
};

export const NoLedgerDefault: Story = {
  name: "无账本 / 琥珀暖阳",
  render: renderWithTheme("amberWarmth", noLedgerDashboardData),
};

export const NoLedgerLavenderDream: Story = {
  name: "无账本 / 薰衣草梦境",
  render: renderWithTheme("lavenderDream", noLedgerDashboardData),
};

export const NoLedgerEmeraldMorning: Story = {
  name: "无账本 / 翡翠晨露",
  render: renderWithTheme("emeraldMorning", noLedgerDashboardData),
};

export const NoLedgerSakuraStory: Story = {
  name: "无账本 / 粉樱物语",
  render: renderWithTheme("sakuraStory", noLedgerDashboardData),
};

export const NoLedgerDeepSeaStarlight: Story = {
  name: "无账本 / 深海星光",
  render: renderWithTheme("deepSeaStarlight", noLedgerDashboardData),
};

export const NoLedgerFlameRed: Story = {
  name: "无账本 / 烈焰赤红",
  render: renderWithTheme("flameRed", noLedgerDashboardData),
};

export const ContinueSetupDefault: Story = {
  name: "继续创建 / 琥珀暖阳",
  render: renderWithTheme(
    "amberWarmth",
    noLedgerDashboardData,
    setupInProgress,
  ),
};

export const ContinueSetupLavenderDream: Story = {
  name: "继续创建 / 薰衣草梦境",
  render: renderWithTheme(
    "lavenderDream",
    noLedgerDashboardData,
    setupInProgress,
  ),
};
