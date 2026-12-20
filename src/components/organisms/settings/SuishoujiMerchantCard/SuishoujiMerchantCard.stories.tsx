import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { makeSuishoujiNoMerchantRows } from "test/mocks/suishouji";

import { SuishoujiMerchantCard } from "./SuishoujiMerchantCard";

const meta = {
  title: "Organisms/Settings/SuishoujiMerchantCard",
  component: SuishoujiMerchantCard,
  args: {
    candidateCount: 95,
    columnCount: 504,
    mode: "import",
    noMerchantRows: makeSuishoujiNoMerchantRows(150),
    noteCount: 27,
    onAdjust: () => {},
    onModeChange: () => {},
  },
} satisfies Meta<typeof SuishoujiMerchantCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ImportAsNone: Story = { name: "记为无商家导入" };
export const FixInFile: Story = {
  name: "去文件里补商家",
  args: { mode: "fix" },
};
export const AllHaveMerchant: Story = {
  name: "都有商家",
  args: { candidateCount: 0, noMerchantRows: [], noteCount: 0 },
};
