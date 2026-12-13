import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { KeyboardDialogStory } from "./KeyboardDialogStory";
import { KeyboardAwareDialog } from "./KeyboardAwareDialog";

const meta = {
  title: "Molecules/UI/KeyboardAwareDialog",
  component: KeyboardAwareDialog,
  args: { open: true },
} satisfies Meta<typeof KeyboardAwareDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithInput: Story = {
  name: "输入时跟随键盘",
  render: (args) => (
    <KeyboardDialogStory Component={KeyboardAwareDialog} args={args} />
  ),
};
