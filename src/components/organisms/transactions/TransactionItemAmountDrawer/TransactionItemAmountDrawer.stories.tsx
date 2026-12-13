import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { receiptSuggestions } from "test/mocks/transactionReceipt";
import { TransactionItemAmountDrawer } from "./TransactionItemAmountDrawer";
const meta = {
  title: "Organisms/Transactions/TransactionItemAmountDrawer",
  component: TransactionItemAmountDrawer,
  args: {
    open: true,
    title: "餐饮 · 午餐",
    categoryId: "lunch",
    currency: "JPY",
    value: "",
    quickAmounts: receiptSuggestions.quickAmounts,
    onConfirm: () => {},
    onClose: () => {},
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("dialog", {
      name: "餐饮 · 午餐 的金额",
    });
    expect(dialog).toHaveAttribute("aria-label", "餐饮 · 午餐 的金额");
    expect(
      dialog.querySelector("[data-bottom-sheet-drag-header]"),
    ).toBeInTheDocument();
    expect(
      body.queryByRole("heading", { name: "餐饮 · 午餐 的金额" }),
    ).not.toBeInTheDocument();
  },
} satisfies Meta<typeof TransactionItemAmountDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;
export const QuickAmounts: Story = { name: "上次与常用金额" };
export const NoQuickAmounts: Story = {
  name: "没有对应快捷金额",
  args: { quickAmounts: [] },
};
export const Cny: Story = { name: "人民币小数精度", args: { currency: "CNY" } };
