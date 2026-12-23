import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import {
  activityLogNow,
  activityLogPageFixture,
  entityTarget,
  ledgerActivity,
  merchantMergeActivity,
} from "test/activityLogFixtures";

import { ActivityLogTemplate } from "./ActivityLog";

const meta = {
  title: "Templates/Settings/ActivityLogTemplate",
  component: ActivityLogTemplate,
  args: {
    canUndo: true,
    initialPage: activityLogPageFixture,
    loadPageAction: async () => ({ page: activityLogPageFixture }),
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
  args: {
    initialPage: { ...activityLogPageFixture, activities: [] },
  },
};
export const Entities: Story = {
  name: "商家合并与改名",
  args: {
    initialPage: {
      ...activityLogPageFixture,
      activities: [
        merchantMergeActivity,
        ledgerActivity({
          createdAt: "2026-12-23T01:00:00.000Z",
          id: "activity-rename",
          targets: [entityTarget()],
        }),
        ...activityLogPageFixture.activities,
      ],
    },
  },
};
