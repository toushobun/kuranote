import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EmojiIcon } from "./EmojiIcon";

const meta = {
  title: "Atoms/Icons/EmojiIcon",
  component: EmojiIcon,
  args: {
    emoji: "🛒",
  },
} satisfies Meta<typeof EmojiIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "有图标（超市）",
};

export const FallbackEmoji: Story = {
  name: "没有图标时显示 emoji",
  args: { emoji: "📦" },
};

const sampleEmojis = [
  "🍽️",
  "🛒",
  "🚃",
  "🏠",
  "💊",
  "💰",
  "💴",
  "🏦",
  "💳",
  "🏪",
  "📦",
];

export const FontSizes: Story = {
  name: "跟随字号",
  render: () => (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {["1rem", "1.5rem", "2rem"].map((fontSize) => (
        <Typography key={fontSize} sx={{ fontSize }}>
          {sampleEmojis.map((emoji) => (
            <EmojiIcon emoji={emoji} key={emoji} />
          ))}
        </Typography>
      ))}
    </Stack>
  ),
};
