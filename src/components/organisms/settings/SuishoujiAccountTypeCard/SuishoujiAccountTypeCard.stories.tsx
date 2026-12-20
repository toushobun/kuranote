import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SuishoujiAccountTypeCard } from "./SuishoujiAccountTypeCard";

const meta = {
  title: "Organisms/Settings/SuishoujiAccountTypeCard",
  component: SuishoujiAccountTypeCard,
  args: {
    accounts: [
      { currency: "JPY", key: "rakuten", name: "📙 Rakuten" },
      { currency: "JPY", key: "icoca", name: "🚙 ICOCA" },
      { currency: "JPY", key: "debit", name: "📘 Debit" },
      { currency: "CNY", key: "wechat", name: "🔵 微信" },
    ],
    onChange: () => {},
    types: new Map([
      ["rakuten", "other"],
      ["icoca", "e_money"],
      ["debit", "bank"],
      ["wechat", "e_money"],
    ] as const),
  },
} satisfies Meta<typeof SuishoujiAccountTypeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "按名称猜的类型" };
