import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { InlineLoading } from "./InlineLoading";

const meta = {
  title: "Atoms/UI/InlineLoading",
  component: InlineLoading,
} satisfies Meta<typeof InlineLoading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "同页继续加载" };
