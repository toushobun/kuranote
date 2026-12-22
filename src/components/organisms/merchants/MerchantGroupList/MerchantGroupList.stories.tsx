import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import { createMerchantRow, createMerchantTagRow } from "test/mocks/merchants";

import { MerchantGroupList } from "./MerchantGroupList";

const tags = [
  createMerchantTagRow({ id: "tag-1", name: "超市" }),
  createMerchantTagRow({
    icon: "dining",
    id: "tag-2",
    name: "餐饮",
    sort_order: 1,
  }),
  createMerchantTagRow({
    icon: "parcel",
    id: "tag-3",
    name: "购物订阅",
    sort_order: 2,
  }),
];

const merchants = [
  createMerchantRow({ id: "m-1", display_name: "来福超市", tags: [tags[0]] }),
  createMerchantRow({
    id: "m-2",
    display_name: "麦当劳",
    note: "公司楼下",
    tags: [tags[1]],
  }),
  createMerchantRow({ id: "m-3", display_name: "吉野家", tags: [tags[1]] }),
  createMerchantRow({
    id: "m-4",
    display_name: "Amazon",
    tags: [tags[0], tags[2]],
  }),
  createMerchantRow({ id: "m-5", display_name: "街边小店", tags: [] }),
];

const meta = {
  title: "Organisms/Merchants/MerchantGroupList",
  component: MerchantGroupList,
  args: {
    archiveTagAction: async () => ({}),
    canManageMerchants: true,
    createTagAction: async () => ({}),
    ledgerId: "story-ledger",
    merchants,
    reorderMerchantsAction: async () => ({}),
    reorderTagsAction: async () => ({}),
    tags,
    updateTagAction: async () => ({}),
  },
} satisfies Meta<typeof MerchantGroupList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "全部收起" };

export const Expanded: Story = {
  name: "展开餐饮",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "展开餐饮" }),
    );
  },
};

export const ReadOnly: Story = {
  name: "只读成员",
  args: { canManageMerchants: false },
};
