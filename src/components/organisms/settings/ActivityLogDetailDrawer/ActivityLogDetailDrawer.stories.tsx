import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import {
  activityLogNow,
  activityMembers,
  activityNames,
  activityTarget,
  ledgerActivity,
  updateTarget,
} from "test/activityLogFixtures";

import { ActivityLogDetailDrawer } from "./ActivityLogDetailDrawer";

const meta = {
  title: "Organisms/Settings/ActivityLogDetailDrawer",
  component: ActivityLogDetailDrawer,
  args: {
    activity: ledgerActivity({ targets: [updateTarget] }),
    actor: activityMembers["user-a"],
    canUndo: true,
    names: activityNames,
    now: activityLogNow,
    onClose: fn(),
    onUndo: fn(),
  },
} satisfies Meta<typeof ActivityLogDetailDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Update: Story = { name: "修改" };
export const Changed: Story = {
  name: "之后又被改过",
  args: {
    activity: ledgerActivity({
      targets: [{ ...updateTarget, undoStatus: "changed" }],
    }),
  },
};
export const Batch: Story = {
  name: "批量删除",
  args: {
    activity: ledgerActivity({
      targets: [
        activityTarget({ change: "delete" }),
        activityTarget({ change: "delete", targetId: "record-2" }),
      ],
    }),
  },
};
