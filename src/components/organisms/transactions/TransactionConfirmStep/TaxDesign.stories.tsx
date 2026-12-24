// 设计图用临时 Story（不合并）
import type { Decorator, Meta, StoryObj } from "@storybook/nextjs-vite";
import { transactionEntryStoryDecorators } from "organisms/transactions/transactionStepFlowStoryUtils";
import { receiptItemsOptions } from "test/mocks/transactionReceipt";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { TransactionStepFlow } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow";

const withV2: Decorator = (Story) => {
  (globalThis as { __taxV2?: boolean }).__taxV2 = true;
  return <Story />;
};
const c = (id: string, name: string, iconName: string) => ({
  id, name, iconName, parentId: "food", parentName: "饮食", parentIconName: "dining", type: "expense" as const,
});
const categoryOptions = [
  c("veg", "蔬菜", "groceries"), c("protein", "蛋白质", "food"), c("fruit", "水果", "fruit"),
  c("season", "调料", "groceries"), c("staple", "主食", "bento"),
  { id: "tax", name: "税费", iconName: "tax", type: "expense" as const },
  ...receiptItemsOptions.categoryOptions,
];
const merchants = [
  { ...flowFixture.merchants[0], id: "hanamasa", name: "肉のハナマサ", searchTexts: [] },
  ...flowFixture.merchants,
];
const cats = ["veg", "protein", "protein", "protein", "protein", "protein", "fruit", "protein", "season", "staple"];
const draft = (amounts: number[], tax?: number) => ({
  items: [
    ...cats.map((categoryId, i) => ({ amount: String(amounts[i]), categoryId, specialStatus: null })),
    ...(tax ? [{ amount: String(tax), categoryId: "tax", specialStatus: null }] : []),
  ],
  merchantId: "hanamasa",
  note: "",
  payments: [{ accountId: flowFixture.accounts[0].id, amount: null }],
  transactionAt: "2026-12-24T02:23:00.000Z",
  type: "expense" as const,
});
const meta = {
  title: "Design/ConsumptionTaxV2",
  component: TransactionStepFlow,
  decorators: [withV2, ...transactionEntryStoryDecorators],
  args: { ...flowFixture, merchants, itemsOptions: { ...receiptItemsOptions, categoryOptions } },
  parameters: { viewport: { defaultViewport: "mobile2" } },
} satisfies Meta<typeof TransactionStepFlow>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Before: Story = {
  name: "1 照小票抄税前价",
  args: { draftValues: draft([280, 1590, 376, 364, 498, 139, 599, 556, 598, 1888]) },
};
export const After: Story = {
  name: "2 合计改大后自动加税费明细",
  args: { draftValues: draft([280, 1590, 376, 364, 498, 139, 599, 556, 598, 1888], 551) },
};
