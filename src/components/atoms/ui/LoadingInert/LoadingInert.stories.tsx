import Button from "@mui/material/Button";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LoadingInert } from "./LoadingInert";

const meta = {
  title: "Atoms/UI/LoadingInert",
  component: LoadingInert,
  args: {
    children: <Button variant="contained">新增账户</Button>,
  },
} satisfies Meta<typeof LoadingInert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
