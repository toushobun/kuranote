import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EmojiIcon } from "./EmojiIcon";
import {
  KURA_ITEM_ICON_NAMES,
  getKuraItemIconSrc,
} from "./kuraItemIconRegistry";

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
  args: { emoji: "🦄" },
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

export const AllItemIcons: Story = {
  name: "全部 KuraNote 物件图标",
  render: () => (
    <Box
      sx={{
        display: "grid",
        gap: 1.5,
        gridTemplateColumns: "repeat(auto-fill, minmax(72px, 1fr))",
        p: 2,
      }}
    >
      {KURA_ITEM_ICON_NAMES.map((name) => (
        <Stack key={name} spacing={0.5} sx={{ alignItems: "center" }}>
          <Box
            alt=""
            component="img"
            src={getKuraItemIconSrc(name)}
            sx={{ height: 40, width: 40 }}
          />
          <Typography sx={{ fontSize: 10, textAlign: "center" }}>
            {name}
          </Typography>
        </Stack>
      ))}
    </Box>
  ),
};
