import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { userErrorMessages } from "internal/user";
import type { LocaleAction } from "types/user";

import { LocaleSettings } from "./LocaleSettings";

// 保存成功会写 cookie 并整页重新加载，Storybook 里只演示保存中和失败。
const pendingAction: LocaleAction = () => new Promise(() => {});
const failingAction: LocaleAction = async () => ({
  error: userErrorMessages.localeUpdateFailed,
});

const meta = {
  title: "Organisms/Settings/LocaleSettings",
  component: LocaleSettings,
  args: { action: pendingAction },
} satisfies Meta<typeof LocaleSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "三种语言（用各自的文字显示）",
};

export const SaveFailed: Story = {
  name: "保存失败时回到原语言",
  args: { action: failingAction },
};
