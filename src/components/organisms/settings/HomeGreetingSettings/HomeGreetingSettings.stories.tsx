import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import type { HomeGreetingSettingsAction } from "types/user";

import { HomeGreetingSettings } from "./HomeGreetingSettings";
import { echoHomeGreetingSettingsAction } from "./homeGreetingSettingsTestUtils";

const failingAction: HomeGreetingSettingsAction = async () => ({
  error: "问候语设置保存失败，请稍后重试。",
});

const meta = {
  title: "Organisms/Settings/HomeGreetingSettings",
  component: HomeGreetingSettings,
  args: {
    action: echoHomeGreetingSettingsAction,
    initialSettings: { enabled: true, holidayCountries: ["CN", "JP"] },
  },
} satisfies Meta<typeof HomeGreetingSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Enabled: Story = {
  name: "启用（中国、日本）",
};

export const Disabled: Story = {
  name: "关闭",
  args: { initialSettings: { enabled: false, holidayCountries: ["CN"] } },
};

export const SaveFailed: Story = {
  name: "保存失败时回滚",
  args: { action: failingAction },
};
