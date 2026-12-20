import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { suishoujiCrossCurrencyTransfers } from "test/mocks/suishouji";

import { SuishoujiCrossCurrencyTransferCard } from "./SuishoujiCrossCurrencyTransferCard";

const meta = {
  title: "Organisms/Settings/SuishoujiCrossCurrencyTransferCard",
  component: SuishoujiCrossCurrencyTransferCard,
  args: {
    amounts: new Map([
      [31, "3017.85"],
      [64, "5893.89"],
    ]),
    disabled: false,
    onChange: () => {},
    rows: suishoujiCrossCurrencyTransfers,
  },
} satisfies Meta<typeof SuishoujiCrossCurrencyTransferCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Prefilled: Story = { name: "按当天汇率预填" };
export const RateMissing: Story = {
  name: "查不到汇率",
  args: { amounts: new Map([[31, "3017.85"]]) },
};
