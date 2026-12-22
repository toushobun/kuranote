import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import {
  createMerchantAliasRow,
  createMerchantRow,
} from "@/test/mocks/merchants";

import { createMerchantPresetOptions } from "test/mocks/merchantPresets";

import { MerchantsTemplate } from "./Merchants";

const tagAction = async () => ({});
const reorderAction = async () => ({});

const tags = [
  {
    icon: "supermarket",
    id: "00000000-0000-4000-8000-000000002001",
    merchant_count: 1,
    name: "超市",
    sort_order: 0,
  },
  {
    icon: "parcel",
    id: "00000000-0000-4000-8000-000000002002",
    merchant_count: 1,
    name: "电商",
    sort_order: 1,
  },
  {
    icon: "dining",
    id: "00000000-0000-4000-8000-000000002003",
    merchant_count: 4,
    name: "餐饮",
    sort_order: 2,
  },
  {
    icon: "furniture",
    id: "00000000-0000-4000-8000-000000002004",
    merchant_count: 3,
    name: "家居",
    sort_order: 3,
  },
  {
    icon: "toiletries",
    id: "00000000-0000-4000-8000-000000002005",
    merchant_count: 5,
    name: "日用",
    sort_order: 4,
  },
];

const merchants = [
  createMerchantRow({
    aliases: [createMerchantAliasRow({ is_preferred: true })],
    display_name: "来福",
    note: "常去的超市",
    tags: [tags[0]],
  }),
  createMerchantRow({
    display_name: "Amazon",
    id: "00000000-0000-4000-8000-000000001002",
    name: "Amazon",
    website_url: "https://www.amazon.co.jp",
    tags: [tags[1]],
  }),
];

const meta = {
  title: "Templates/Merchants/MerchantsTemplate",
  component: MerchantsTemplate,
  args: {
    loadPresetsAction: async () => ({ options: createMerchantPresetOptions() }),
    addPresetsAction: async () => ({}),
    archiveAction: tagAction,
    createAction: tagAction,
    ledgerId: "ledger-1",
    merchants,
    reorderAction,
    tags,
    updateAction: tagAction,
  },
} satisfies Meta<typeof MerchantsTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "按分类分组" };

export const Searching: Story = {
  name: "搜索别名",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      within(canvasElement).getByLabelText("搜索商家"),
      "来福",
    );
  },
};

export const SearchEmpty: Story = {
  name: "搜索无结果",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      within(canvasElement).getByLabelText("搜索商家"),
      "不存在",
    );
  },
};

export const Empty: Story = {
  name: "无商家",
  args: { merchants: [] },
};

export const SaveSuccess: Story = {
  name: "编辑保存成功反馈",
  args: { saveResult: "updated" },
};

export const ArchiveSuccess: Story = {
  name: "归档成功反馈",
  args: { saveResult: "archived" },
};

export const PresetsAdded: Story = {
  args: { saveResult: "presets-added", presetAddedCount: 3 },
};
