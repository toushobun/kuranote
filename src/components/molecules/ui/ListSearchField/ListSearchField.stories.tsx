import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";

import { ListSearchField } from "./ListSearchField";

const meta = {
  title: "Molecules/UI/ListSearchField",
  component: ListSearchField,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420, p: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    ariaLabel: "搜索支出分类",
    onChange: () => {},
    placeholder: "搜索支出分类",
    value: "",
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <ListSearchField {...args} onChange={setValue} value={value} />;
  },
} satisfies Meta<typeof ListSearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "搜索框" };

export const WithSelect: Story = {
  name: "右边带「选择」",
  args: { trailing: <ListSelectionEnterButton onClick={() => {}} /> },
};
