import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AuthLocaleSwitch } from "./AuthLocaleSwitch";

const meta = {
  title: "Molecules/Auth/AuthLocaleSwitch",
  component: AuthLocaleSwitch,
} satisfies Meta<typeof AuthLocaleSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "三种语言（当前语言加粗）",
};
