import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import Box from "@mui/material/Box";
import { PickerSearchField } from "./PickerSearchField";

const meta = {
  title: "Molecules/Transactions/PickerSearchField",
  component: PickerSearchField,
  args: {
    placeholder: "搜索商家",
    value: "",
    onChange: () => undefined,
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <Box sx={{ maxWidth: 390, overflow: "hidden" }}>
        <PickerSearchField {...args} value={value} onChange={setValue} />
      </Box>
    );
  },
} satisfies Meta<typeof PickerSearchField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { name: "搜索商家" };
export const Filled: Story = {
  name: "搜索小分类 · 有内容",
  args: { placeholder: "搜索小分类", value: "早餐" },
};
