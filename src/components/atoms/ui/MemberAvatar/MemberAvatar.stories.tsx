import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MemberAvatar } from "./MemberAvatar";

const meta = {
  title: "Atoms/UI/MemberAvatar",
  component: MemberAvatar,
  args: { color: "sky", name: "鄧淞文", seed: "user-1" },
} satisfies Meta<typeof MemberAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FallbackColor: Story = { args: { color: null, name: "小美" } };
