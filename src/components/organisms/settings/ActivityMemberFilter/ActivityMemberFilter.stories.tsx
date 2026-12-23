import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { activityMembers } from "test/activityLogFixtures";

import { ActivityMemberFilter } from "./ActivityMemberFilter";

const meta = {
  title: "Organisms/Settings/ActivityMemberFilter",
  component: ActivityMemberFilter,
  args: {
    members: Object.values(activityMembers),
    onChange: fn(),
    value: null,
  },
} satisfies Meta<typeof ActivityMemberFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = { name: "所有人" };
export const Selected: Story = {
  name: "选了一个成员",
  args: { value: "user-b" },
};
