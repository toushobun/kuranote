import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { KeyboardDialogStory } from "molecules/ui/KeyboardAwareDialog/KeyboardDialogStory";
import { BottomSheetDialog } from "./BottomSheetDialog";

const meta = {
  title: "Molecules/UI/BottomSheetDialog",
  component: BottomSheetDialog,
  args: { open: true },
} satisfies Meta<typeof BottomSheetDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithInput: Story = {
  name: "输入时跟随键盘",
  render: (args) => (
    <KeyboardDialogStory Component={BottomSheetDialog} args={args} />
  ),
};
