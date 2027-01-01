import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MerchantCreateTemplate } from "./MerchantCreate";

const meta = {
  title: "Templates/Merchants/MerchantCreateTemplate",
  component: MerchantCreateTemplate,
  args: {
    createMerchantAction: async () => ({}),
    fetchIconAction: async () => ({
      iconUrl: "https://t2.gstatic.com/faviconV2?url=https://example.com",
      success: "网站图标已获取，保存后会缓存",
    }),
    ledgerId: "ledger-1",
    matchPresetAction: async (name) => ({
      exists: ["711", "seven-eleven"].includes(name.toLowerCase()),
      preset: ["罗森", "lawson", "ローソン"].includes(name.toLowerCase())
        ? {
            aliases: ["罗森", "LAWSON"],
            iconUrl: null,
            key: "lawson",
            name: "ローソン",
            tagNames: ["便利店"],
            websiteUrl: "https://www.lawson.co.jp/",
          }
        : null,
    }),
    tags: [
      {
        icon: "convenience-store",
        id: "tag-cvs",
        merchant_count: 0,
        name: "便利店",
        sort_order: 0,
      },
    ],
  },
} satisfies Meta<typeof MerchantCreateTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "新增商家页面" };

export const PresetMatch: Story = {
  name: "名称对上预设商家（#1505）",
  args: { initialName: "罗森" },
};

export const NameExists: Story = {
  name: "账本里已有同名商家（#1505）",
  args: { initialName: "711" },
};

export const NameAvailable: Story = {
  name: "名称可以新增（#1505）",
  args: { initialName: "街角的小店" },
};

export const NameChecking: Story = {
  name: "名称检查中（#1505）",
  args: {
    initialName: "ドン",
    matchPresetAction: () => new Promise<never>(() => {}),
  },
};
