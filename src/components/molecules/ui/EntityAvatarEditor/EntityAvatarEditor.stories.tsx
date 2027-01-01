import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { accountWebsiteIconFixture } from "test/mocks/accounts";

import { EntityAvatarEditor } from "./EntityAvatarEditor";

const meta = {
  title: "Molecules/UI/EntityAvatarEditor",
  component: EntityAvatarEditor,
  args: {
    iconUrl: "",
    kind: "merchant",
    name: "LIFE超市",
    onClear: () => {},
    status: "idle",
    toneKey: "merchant-1",
  },
} satisfies Meta<typeof EntityAvatarEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { name: "没有图标" };

export const Loading: Story = { name: "获取中", args: { status: "loading" } };

export const Success: Story = {
  name: "已获取图标",
  args: { iconUrl: accountWebsiteIconFixture.icon_url, status: "success" },
};

export const Error: Story = {
  name: "获取失败",
  args: { error: "网址无法访问，请确认后重试。", status: "error" },
};

export const Account: Story = {
  name: "账户",
  args: {
    iconUrl: accountWebsiteIconFixture.icon_url,
    kind: "account",
    name: "三菱UFJ银行",
    status: "success",
    toneKey: "account-1",
  },
};

const imageActions = {
  download: async () => ({ error: "Storybook 中不下载图片" }),
  upload: async () => ({ error: "Storybook 中不上传图片" }),
};

export const Changeable: Story = {
  name: "可更换头像（点头像打开抽屉）",
  args: {
    imageActions,
    kind: "account",
    name: "日元现金",
    onSelect: () => {},
    toneKey: "account-1",
  },
};

export const Preset: Story = {
  name: "预设图标",
  args: {
    iconUrl: "kura:bank",
    imageActions,
    kind: "account",
    name: "三井住友银行",
    onSelect: () => {},
    toneKey: "account-1",
  },
};
