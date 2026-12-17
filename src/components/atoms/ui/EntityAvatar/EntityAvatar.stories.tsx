import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { accountWebsiteIconFixture } from "test/mocks/accounts";

import { EntityAvatar } from "./EntityAvatar";

const meta = {
  title: "Atoms/UI/EntityAvatar",
  component: EntityAvatar,
  args: {
    kind: "merchant",
    name: "LIFE超市",
    size: 48,
    toneKey: "merchant-1",
  },
} satisfies Meta<typeof EntityAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MerchantText: Story = { name: "商家（名称文字）" };

export const MerchantIcon: Story = {
  name: "商家（图标铺满）",
  args: { iconUrl: accountWebsiteIconFixture.icon_url },
};

export const AccountText: Story = {
  name: "账户（名称文字）",
  args: { kind: "account", name: "日元现金", toneKey: "account-1" },
};

export const AccountIcon: Story = {
  name: "账户（图标铺满）",
  args: {
    kind: "account",
    name: "三菱UFJ银行",
    iconUrl: accountWebsiteIconFixture.icon_url,
    toneKey: "account-1",
  },
};

export const Loading: Story = {
  name: "获取中",
  args: { loading: true, loadingLabel: "正在获取网站图标…", size: 72 },
};

export const Sizes: Story = {
  name: "各处尺寸",
  render: (args) => (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      {[24, 34, 40, 48, 72].map((size) => (
        <EntityAvatar key={size} {...args} size={size} />
      ))}
    </Stack>
  ),
};
