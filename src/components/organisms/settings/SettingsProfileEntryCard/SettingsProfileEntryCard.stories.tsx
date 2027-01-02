import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SettingsProfileEntryCard } from "./SettingsProfileEntryCard";

const meta = {
  title: "Organisms/Settings/SettingsProfileEntryCard",
  component: SettingsProfileEntryCard,
  args: {
    profile: { avatarUrl: null, displayName: "小布" },
  },
} satisfies Meta<typeof SettingsProfileEntryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "无头像（显示昵称首字）",
};

export const Loading: Story = {
  name: "加载中",
  args: { profile: undefined },
};
