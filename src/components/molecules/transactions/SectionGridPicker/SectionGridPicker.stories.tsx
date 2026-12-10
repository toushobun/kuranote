import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Box from "@mui/material/Box";
import { SectionGridPicker } from "./SectionGridPicker";
import { PickerGridCell } from "./PickerGridCell";

const meta = {
  title: "Molecules/Transactions/SectionGridPicker",
  component: SectionGridPicker,
  decorators: [
    (Story) => (
      <Box sx={{ display: "flex", height: 420, maxWidth: 390 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    sections: ["饮食", "出行", "居住", "购物"].map((name) => ({
      key: name,
      label: name,
      title: name,
      content: Array.from({ length: 7 }, (_, index) => (
        <PickerGridCell
          key={index}
          icon="🍎"
          label={`${name}${index + 1}`}
          selected={index === 1}
          disabled={index === 2}
          onClick={() => undefined}
        />
      )),
    })),
  },
} satisfies Meta<typeof SectionGridPicker>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "两栏联动滚动" };
export const Search: Story = {
  name: "无左栏搜索结果",
  args: { hideSidebar: true },
};

export const ThreeColumns: Story = { name: "每行 3 个", args: { columns: 3 } };
