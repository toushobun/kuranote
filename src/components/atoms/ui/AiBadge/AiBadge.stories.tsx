import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Typography from "@mui/material/Typography";

import { AiBadge } from "./AiBadge";

const meta = {
  title: "Atoms/UI/AiBadge",
  component: AiBadge,
} satisfies Meta<typeof AiBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AfterName: Story = {
  name: "跟在名字后",
  render: () => (
    <Typography sx={{ color: "text.secondary" }} variant="caption">
      鄧淞文
      <AiBadge />
    </Typography>
  ),
};
