import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import { EntityAvatarPickerDrawer } from "./EntityAvatarPickerDrawer";

const meta = {
  title: "Molecules/UI/EntityAvatarPickerDrawer",
  component: EntityAvatarPickerDrawer,
  args: {
    iconUrl: "kura:bank",
    imageActions: {
      download: async () => ({ error: "没有取到这张图片，请确认是图片网址。" }),
      upload: async () => ({ error: "Storybook 中不上传图片" }),
    },
    kind: "account",
    onClose: () => {},
    onSelect: () => {},
    open: true,
  },
} satisfies Meta<typeof EntityAvatarPickerDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Icons: Story = { name: "图标（账户）" };

export const MerchantIcons: Story = {
  name: "图标（商家）",
  args: { iconUrl: "kura:bread", kind: "merchant" },
};

export const Image: Story = {
  name: "图片",
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("button", { name: "图片" }));
  },
};

export const ImageUrl: Story = {
  name: "网址",
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("button", { name: "网址" }));
  },
};
