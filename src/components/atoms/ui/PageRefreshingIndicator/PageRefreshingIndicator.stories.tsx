import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PageRefreshingIndicator } from "./PageRefreshingIndicator";

const meta = {
  title: "Atoms/UI/PageRefreshingIndicator",
  component: PageRefreshingIndicator,
  args: { placement: "inline" },
} satisfies Meta<typeof PageRefreshingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  name: "标题旁（明细、统计）",
  render: (args) => (
    <Stack direction="row" sx={{ alignItems: "center", p: 2 }}>
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 900 }}>
        小票明细
      </Typography>
      <PageRefreshingIndicator {...args} />
    </Stack>
  ),
};

export const Fixed: Story = {
  name: "右上角（首页、我的）",
  args: { placement: "fixed" },
};
