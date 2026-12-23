import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerBasicInfoDialog } from "./LedgerBasicInfoDialog";

const meta = {
  title: "Organisms/Ledgers/LedgerBasicInfoDialog",
  component: LedgerBasicInfoDialog,
  args: {
    field: "ledgerName",
    initialValue: "家庭账本",
    onClose: () => {},
    onSubmit: async () => true,
  },
} satisfies Meta<typeof LedgerBasicInfoDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LedgerName: Story = {
  name: "修改账本名称",
};

export const BaseCurrency: Story = {
  name: "修改默认货币",
  args: { field: "baseCurrency", initialValue: "JPY" },
};
