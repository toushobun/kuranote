import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { serverFallbackTimeZone } from "config/dateTime";
import type { ActivityLogPage, LedgerActivity } from "internal/activityLog";
import {
  activityDayCountsFixture,
  activityLogNow,
  activityLogPageFixture,
  activityTodayPageFixture,
  entityTarget,
  importActivity,
  ledgerActivity,
  merchantMergeActivity,
  settingTarget,
} from "test/activityLogFixtures";

import type { LoadActivityLogPageAction } from "types/activityLog";
import { getDateKeyInTimeZone } from "utils/transactions";

import { ActivityLogTemplate } from "./ActivityLog";

/** 展开某一天时返回示例数据里那天的操作。 */
const loadFixtureDay: LoadActivityLogPageAction = async ({ day }) => {
  return {
    page: {
      ...activityLogPageFixture,
      activities: activityLogPageFixture.activities.filter(
        (activity) =>
          getDateKeyInTimeZone(activity.createdAt, serverFallbackTimeZone) ===
          day,
      ),
    },
  };
};

/** 今天的内容换成这些操作（条数跟着变）。 */
function todayWith(activities: LedgerActivity[]): {
  initialDayCounts: typeof activityDayCountsFixture;
  initialDayPage: ActivityLogPage;
} {
  return {
    initialDayCounts: [
      { count: activities.length, day: "2026-12-23" },
      ...activityDayCountsFixture.slice(1),
    ],
    initialDayPage: { ...activityLogPageFixture, activities },
  };
}

const meta = {
  title: "Templates/Settings/ActivityLogTemplate",
  component: ActivityLogTemplate,
  args: {
    canUndo: true,
    initialDayCounts: activityDayCountsFixture,
    initialDayPage: activityTodayPageFixture,
    loadDayCountsAction: async () => ({ dayCounts: activityDayCountsFixture }),
    loadPageAction: loadFixtureDay,
    now: activityLogNow,
    undoAction: async () => ({ result: { skipped: 0, undone: 1 } }),
  },
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
} satisfies Meta<typeof ActivityLogTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "操作记录" };
export const ReadOnly: Story = { name: "只读成员", args: { canUndo: false } };
export const Empty: Story = {
  name: "没有记录",
  args: { initialDayCounts: [], initialDayPage: null },
};
export const Entities: Story = {
  name: "商家合并与改名",
  args: todayWith([
    merchantMergeActivity,
    ledgerActivity({
      createdAt: "2026-12-23T01:00:00.000Z",
      id: "activity-rename",
      targets: [entityTarget()],
    }),
    ...activityTodayPageFixture.activities,
  ]),
};
export const Settings: Story = {
  name: "账本设置、成员与导入",
  args: todayWith([
    importActivity,
    ledgerActivity({
      createdAt: "2026-12-23T01:30:00.000Z",
      id: "activity-ledger",
      targets: [settingTarget()],
    }),
    ledgerActivity({
      actorUserId: "user-b",
      createdAt: "2026-12-23T01:00:00.000Z",
      id: "activity-join",
      targets: [
        settingTarget({
          after: {
            failureCount: null,
            name: "小美",
            role: "member",
            successCount: null,
          },
          afterSnapshot: null,
          before: null,
          beforeSnapshot: null,
          change: "create",
          targetId: "member-b",
          targetType: "member",
        }),
      ],
    }),
  ]),
};

/** 某一天操作很多：一天 20 条一页，滚到底读下一页；往下滑时组标题和日期停在顶部。 */
const busyDayActivities = Array.from({ length: 45 }, (_, index) =>
  ledgerActivity({
    createdAt: new Date(
      Date.parse("2026-12-23T02:40:00.000Z") - index * 60_000,
    ).toISOString(),
    id: `activity-busy-${index}`,
  }),
);

const loadBusyDay: LoadActivityLogPageAction = async ({ before }) => {
  const start = before
    ? busyDayActivities.findIndex((activity) => activity.id === before.id) + 1
    : 0;
  const activities = busyDayActivities.slice(start, start + 20);
  const last = activities.at(-1);
  return {
    page: {
      ...activityLogPageFixture,
      activities,
      nextCursor:
        last && start + 20 < busyDayActivities.length
          ? { createdAt: last.createdAt, id: last.id }
          : null,
    },
  };
};

export const BusyDay: Story = {
  name: "某天很多条",
  args: {
    initialDayCounts: [
      { count: busyDayActivities.length, day: "2026-12-23" },
      ...activityDayCountsFixture.slice(1),
    ],
    initialDayPage: {
      ...activityLogPageFixture,
      activities: busyDayActivities.slice(0, 20),
      nextCursor: {
        createdAt: busyDayActivities[19].createdAt,
        id: busyDayActivities[19].id,
      },
    },
    loadPageAction: loadBusyDay,
  },
};
