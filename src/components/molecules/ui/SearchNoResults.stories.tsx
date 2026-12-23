import Button from "@mui/material/Button";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { SearchNoResults } from "./SearchNoResults";

const meta = {
  title: "Molecules/UI/SearchNoResults",
  component: SearchNoResults,
  decorators: [
    (Story) => (
      <UserThemeProvider>
        <Story />
      </UserThemeProvider>
    ),
  ],
} satisfies Meta<typeof SearchNoResults>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "无搜索结果" };

export const WithAction: Story = {
  name: "带操作按钮",
  args: { action: <Button variant="outlined">新增商家“星野咖啡”</Button> },
};
