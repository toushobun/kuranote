import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { merchantStepFixture } from "test/mocks/transactionStepFlow";
import { MerchantStep } from "./MerchantStep";
const meta = {
  title: "Organisms/Transactions/MerchantStep",
  component: MerchantStep,
  args: merchantStepFixture,
  decorators: [
    (Story) => (
      <div style={{ height: 520 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MerchantStep>;
export default meta;
type Story = StoryObj<typeof meta>;
export const MerchantDefault: Story = { name: "商家默认（常用不足八个）" };

export const EmptyMerchants: Story = {
  name: "没有商家",
  args: { merchants: [], frequentMerchants: [] },
};

export const FilteredMerchants: Story = {
  name: "商家分类联动",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement.ownerDocument.body).getByRole("button", {
        name: "餐饮",
      }),
    );
  },
};

export const MerchantSearch: Story = {
  name: "商家搜索",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      within(canvasElement.ownerDocument.body).getByRole("textbox", {
        name: "搜索商家",
      }),
      "LIFE",
    );
  },
};

export const MerchantAliasSearch: Story = {
  name: "商家搜索命中别名",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      within(canvasElement.ownerDocument.body).getByRole("textbox", {
        name: "搜索商家",
      }),
      "ライフ",
    );
  },
};

export const NoSearchResults: Story = {
  name: "搜索不到商家",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      within(canvasElement.ownerDocument.body).getByRole("textbox", {
        name: "搜索商家",
      }),
      "星野咖啡",
    );
  },
};

export const WithoutCreatePermission: Story = {
  name: "无管理权限（隐藏新增入口）",
  args: { onAddMerchant: undefined },
};
