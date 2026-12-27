import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PendingSpinner } from "./PendingSpinner";

const meta = {
  title: "Atoms/UI/PendingSpinner",
  component: PendingSpinner,
  args: {
    children: <CheckRoundedIcon color="primary" />,
    color: "primary",
    size: 20,
  },
} satisfies Meta<typeof PendingSpinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { name: "平时", args: { pending: false } };

export const Pending: Story = { name: "保存中", args: { pending: true } };
