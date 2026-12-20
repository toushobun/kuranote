import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import {
  suishoujiKnownNoteMerchants,
  suishoujiNoteMerchantGroups,
} from "test/mocks/suishouji";

import { SuishoujiNoteMerchantDrawer } from "./SuishoujiNoteMerchantDrawer";

const meta = {
  title: "Organisms/Settings/SuishoujiNoteMerchantDrawer",
  component: SuishoujiNoteMerchantDrawer,
  args: {
    accepted: suishoujiKnownNoteMerchants,
    groups: suishoujiNoteMerchantGroups,
    onClose: () => {},
    onConfirm: () => {},
    open: true,
    sessionId: 1,
  },
} satisfies Meta<typeof SuishoujiNoteMerchantDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "认识的商家与可能是商家" };
export const EditName: Story = {
  name: "修改商家名",
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      body.getByRole("button", { name: "修改商家名：鹤桥商业街" }),
    );
  },
};
