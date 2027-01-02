import { userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  accountHolderOptionsFixture,
  accountPlaceholderHolderOptionsFixture,
  createMemberAccountHolder,
  inactiveAccountHolderOptionFixture,
} from "test/mocks/accountHolders";
import {
  accountWebsiteIconFixture,
  bankAccountFixture,
  fetchAccountIconFixture,
} from "test/mocks/accounts";

import { AccountForm } from "./AccountForm";

const meta = {
  component: AccountForm,
  title: "Organisms/Accounts/AccountForm",
  args: {
    action: async () => {},
    fetchIconAction: fetchAccountIconFixture,
    defaultCurrency: "JPY",
    holderOptions: accountHolderOptionsFixture,
    placeholderHolderOptions: accountPlaceholderHolderOptionsFixture,
  },
} satisfies Meta<typeof AccountForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "初始状态" };

export const Pending: Story = { name: "提交中", args: { pending: true } };

export const NoHolderOptions: Story = {
  name: "无可选持有人",
  args: { holderOptions: [], placeholderHolderOptions: [] },
};

export const Edit: Story = {
  name: "编辑：以当前值填入",
  args: { account: bankAccountFixture },
};

export const EditCurrencyLocked: Story = {
  name: "编辑：已有交易不能改币种",
  args: { account: { ...bankAccountFixture, has_transactions: true } },
};

export const EditInactiveHolder: Story = {
  name: "编辑：非活跃成员持有人",
  args: {
    account: {
      ...bankAccountFixture,
      holders: [createMemberAccountHolder(inactiveAccountHolderOptionFixture)],
    },
  },
};

const accountWithWebsite = {
  ...bankAccountFixture,
  website_url: accountWebsiteIconFixture.website_url,
};
const fetchIcon: NonNullable<Story["play"]> = async ({ canvasElement }) => {
  await userEvent.click(
    within(canvasElement).getByRole("button", { name: "获取图标" }),
  );
};

export const IconLoading: Story = {
  name: "网站图标：获取中",
  args: {
    account: accountWithWebsite,
    fetchIconAction: () => new Promise(() => {}),
  },
  play: fetchIcon,
};

export const IconSuccess: Story = {
  name: "网站图标：已获取",
  args: { account: { ...accountWithWebsite, ...accountWebsiteIconFixture } },
};

export const IconError: Story = {
  name: "网站图标：获取失败",
  args: {
    account: accountWithWebsite,
    fetchIconAction: async () => ({}),
  },
  play: fetchIcon,
};

export const AvatarPreset: Story = {
  name: "头像：预设图标（点头像可更换）",
  args: {
    account: {
      ...bankAccountFixture,
      icon_url: "kura:bank",
      website_url: null,
    },
    avatarImageActions: {
      download: async () => ({ error: "Storybook 中不下载图片" }),
      upload: async () => ({ error: "Storybook 中不上传图片" }),
    },
  },
};

export const CardLastDigits: Story = {
  name: "卡号后四位：已填两个",
  args: {
    account: {
      ...bankAccountFixture,
      type: "credit_card",
      card_last_digits: ["6337", "1024"],
    },
  },
};

export const DisabledAccount: Story = {
  name: "已停用的账户",
  args: {
    account: { ...bankAccountFixture, is_disabled: true },
  },
};
