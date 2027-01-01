import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { repeatPatterns } from "test/mocks/merchantRepeat";
import { flowFixture } from "test/mocks/transactionStepFlow";

import { RepeatEntryTemplate } from "./RepeatEntry";
import { RepeatEntrySkeleton } from "./RepeatEntrySkeleton";

const meta = {
  args: {
    frequentMerchants: flowFixture.frequentMerchants,
    merchant: flowFixture.merchants[0],
    merchantTags: flowFixture.merchantTags,
    merchants: flowFixture.merchants,
    patterns: repeatPatterns,
    period: "3m",
  },
  component: RepeatEntryTemplate,
  parameters: { layout: "fullscreen" },
  title: "Templates/Repeat/RepeatEntry",
} satisfies Meta<typeof RepeatEntryTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "近 3 个月" };

export const Empty: Story = {
  name: "近 3 个月没有记录",
  args: { patterns: [] },
};

export const PickMerchant: Story = {
  name: "还没选商家",
  args: { merchant: null, patterns: [] },
};

export const Loading: Story = {
  name: "加载画面",
  render: () => <RepeatEntrySkeleton />,
};
