import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { NavigationFeedbackLink } from "./NavigationFeedbackLink";

const meta = {
  title: "Atoms/UI/NavigationFeedbackLink",
  component: NavigationFeedbackLink,
  args: {
    href: "/accounts",
    children: "账户管理",
    sx: { display: "flex", justifyContent: "flex-start", p: 2, width: "100%" },
  },
} satisfies Meta<typeof NavigationFeedbackLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "默认" };

export const Pressed: Story = {
  name: "按下中（内容变淡）",
  play: ({ canvasElement }) => {
    canvasElement.querySelector("a")?.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
      }),
    );
  },
};
