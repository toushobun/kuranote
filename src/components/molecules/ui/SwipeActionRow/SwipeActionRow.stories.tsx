import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { SwipeActionRow } from "./SwipeActionRow";

function Row({ title, amount }: { amount: string; title: string }) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, py: 1.5 }}>
      <Typography sx={{ flex: 1, fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ fontWeight: 700 }}>{amount}</Typography>
    </Box>
  );
}

const meta = {
  title: "Molecules/UI/SwipeActionRow",
  component: SwipeActionRow,
  args: {
    actions: [{ key: "delete", label: "删除", onClick: fn(), tone: "delete" }],
    children: <Row amount="-¥486" title="7-Eleven" />,
  },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: "background.paper", px: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SwipeActionRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DeleteOnly: Story = {
  name: "只有删除",
};

export const TwoActions: Story = {
  name: "两个按钮",
  args: {
    actions: [
      { key: "copy", label: "复制", onClick: fn(), tone: "neutral" },
      { key: "delete", label: "删除", onClick: fn(), tone: "delete" },
    ],
  },
};
