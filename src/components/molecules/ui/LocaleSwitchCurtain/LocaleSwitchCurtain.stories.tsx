import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LocaleSwitchCurtain } from "./LocaleSwitchCurtain";

const meta = {
  title: "Molecules/UI/LocaleSwitchCurtain",
  component: LocaleSwitchCurtain,
  args: {
    locale: "ja",
    onCovered: () => {},
    origin: { x: 195, y: 420 },
  },
} satisfies Meta<typeof LocaleSwitchCurtain>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Japanese: Story = { name: "切换到日语" };

export const English: Story = {
  name: "切换到英语",
  args: { locale: "en" },
};
