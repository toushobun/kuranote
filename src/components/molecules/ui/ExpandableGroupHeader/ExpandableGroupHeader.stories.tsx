import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Typography from "@mui/material/Typography";

import { ExpandableGroupHeader } from "./ExpandableGroupHeader";

const meta = {
  title: "Molecules/UI/ExpandableGroupHeader",
  component: ExpandableGroupHeader,
  args: {
    caption: (
      <Typography color="textSecondary" variant="body2">
        12 个商家
      </Typography>
    ),
    expanded: false,
    icon: "dining",
    name: "餐饮",
    onToggle: () => {},
  },
} satisfies Meta<typeof ExpandableGroupHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = { name: "收起" };

export const Expanded: Story = { name: "展开", args: { expanded: true } };
