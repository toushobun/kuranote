import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerMemberAvatar } from "./LedgerMemberAvatar";

const meta = {
  title: "Molecules/Ledgers/LedgerMemberAvatar",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  name: "成员（个性色）与待邀请成员",
  render: () => (
    <Stack direction="row" spacing={1.5}>
      {(["amber", "sakura"] as const).map((color) => (
        <Box key={color} sx={avatarBoxSx}>
          <LedgerMemberAvatar avatarUrl={null} displayColor={color} />
        </Box>
      ))}
      <Box sx={avatarBoxSx}>
        <LedgerMemberAvatar variant="placeholder" />
      </Box>
    </Stack>
  ),
};

const avatarBoxSx = { height: 30, width: 30 };
