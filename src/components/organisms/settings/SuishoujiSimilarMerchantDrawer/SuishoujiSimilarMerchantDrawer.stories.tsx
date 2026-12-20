import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { suishoujiSimilarMerchantGroups } from "test/mocks/suishouji";

import { SuishoujiSimilarMerchantDrawer } from "./SuishoujiSimilarMerchantDrawer";

const meta = {
  title: "Organisms/Settings/SuishoujiSimilarMerchantDrawer",
  component: SuishoujiSimilarMerchantDrawer,
  args: {
    groups: suishoujiSimilarMerchantGroups,
    onClose: () => {},
    onConfirm: () => {},
    open: true,
    selections: new Map(),
    sessionId: 1,
  },
} satisfies Meta<typeof SuishoujiSimilarMerchantDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "默认都不合并" };
export const Merged: Story = {
  name: "已勾选一组",
  args: { selections: new Map([["西松屋", "西松屋"]]) },
};
