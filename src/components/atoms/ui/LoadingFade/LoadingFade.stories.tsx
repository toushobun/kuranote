import Skeleton from "@mui/material/Skeleton";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LoadingFade } from "./LoadingFade";

const meta = {
  title: "Atoms/UI/LoadingFade",
  component: LoadingFade,
  args: {
    children: <Skeleton variant="rounded" height={96} />,
  },
} satisfies Meta<typeof LoadingFade>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "骨架淡入" };
