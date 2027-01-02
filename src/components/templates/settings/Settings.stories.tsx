import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SettingsTemplate } from "./Settings";

const meta = {
  title: "Templates/Settings/SettingsTemplate",
  component: SettingsTemplate,
  args: {
    currentLedgerName: "家庭账本",
    profile: { avatarUrl: null, displayName: "小布" },
  },
} satisfies Meta<typeof SettingsTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "我的 / 设置入口页",
};

export const NoLedger: Story = {
  name: "未创建账本",
  args: { currentLedgerName: null },
};

export const Loading: Story = {
  name: "加载画面（个人卡片未读到）",
  args: { currentLedgerName: undefined, profile: undefined },
};
