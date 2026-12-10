import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { userEvent, within } from "storybook/test";
import { PickerDrawerHeader } from "./PickerDrawerHeader";

const meta = {
  title: "Molecules/Transactions/PickerDrawerHeader",
  component: PickerDrawerHeader,
  args: { title: "选择商家", closeLabel: "关闭", onClose: () => {} },
} satisfies Meta<typeof PickerDrawerHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NoMenu: Story = {};
export const SettingsMenu: Story = {
  args: {
    settings: {
      columns: 4,
      onColumnsChange: () => {},
      actions: [
        {
          label: "新增商家",
          icon: <StorefrontOutlinedIcon />,
          onClick: () => {},
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "设置" }),
    );
  },
};
