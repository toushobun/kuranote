import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { activityLogMessages as m } from "config/activityLogMessages";
import { activityMembers } from "test/activityLogFixtures";

import { ActivityLogRow } from "./ActivityLogRow";

const meta = {
  title: "Organisms/Settings/ActivityLogRow",
  component: ActivityLogRow,
  args: {
    actor: activityMembers["user-a"],
    actorUserId: "user-a",
    canUndo: true,
    onOpen: fn(),
    onUndo: fn(),
    targetText: "全家 · ¥1,280 → ¥1,580",
    time: "11:40",
    undone: false,
    verb: m.verbs.update,
  },
} satisfies Meta<typeof ActivityLogRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "可撤回" };
export const Undone: Story = { name: "已撤回", args: { undone: true } };
export const ReadOnly: Story = { name: "不能撤回", args: { canUndo: false } };
