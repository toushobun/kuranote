import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import {
  ExpandableGroupCard,
  ExpandableGroupEmptyText,
} from "./ExpandableGroupCard";
import { ExpandableGroupCardListSkeleton } from "./ExpandableGroupCardSkeleton";

const meta = {
  title: "Molecules/UI/ExpandableGroupCard",
  component: ExpandableGroupCard,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420, p: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    children: <ExpandableGroupEmptyText>还没有小分类</ExpandableGroupEmptyText>,
    expanded: true,
    icon: "dining",
    name: "餐饮",
    onToggle: () => {},
  },
  render: function Render(args) {
    const [expanded, setExpanded] = useState(args.expanded);
    return (
      <ExpandableGroupCard
        {...args}
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
      />
    );
  },
} satisfies Meta<typeof ExpandableGroupCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = { name: "展开" };

export const Collapsed: Story = { name: "收起", args: { expanded: false } };

export const DropTarget: Story = {
  name: "拖到收起的分组上",
  args: { dropTarget: true, expanded: false },
};

export const Skeleton: Story = {
  name: "加载骨架",
  render: () => <ExpandableGroupCardListSkeleton count={3} />,
};
