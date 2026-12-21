import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { createMerchantMergeOptions } from "@/test/mocks/merchants";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";

import { MerchantMergeSection } from "./MerchantMergeSection";

const meta = {
  title: "Organisms/Merchants/MerchantMergeSection",
  component: MerchantMergeSection,
  args: {
    loadOptionsAction: async () => ({
      mergeOptions: createMerchantMergeOptions(),
    }),
    mergeAction: () => {},
    mergePending: false,
    mergeState: {},
    source: {
      displayName: "西松屋1",
      iconUrl: null,
      id: "00000000-0000-4000-8000-000000001001",
      name: "西松屋1",
    },
  },
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
} satisfies Meta<typeof MerchantMergeSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Entry: Story = { name: "入口卡" };

export const Pick: Story = {
  name: "选择合并到的商家",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /合并到其他商家/ }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/写法相近/)).toBeInTheDocument();
  },
};

export const Confirm: Story = {
  name: "确认合并",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /合并到其他商家/ }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      await body.findByRole("button", { name: /^西松屋38 笔记录/ }),
    );
    await expect(await body.findByText("合并后的名称")).toBeInTheDocument();
  },
};

export const PickPreset: Story = {
  name: "从预设选",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /合并到其他商家/ }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("tab", { name: "从预设选" }));
    await expect(
      await body.findByText(/购物订阅 · 日本 · 写法相近/),
    ).toBeInTheDocument();
  },
};

export const ConfirmPreset: Story = {
  name: "确认合并到预设商家",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /合并到其他商家/ }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("tab", { name: "从预设选" }));
    await userEvent.click(await body.findByRole("button", { name: /^西松屋/ }));
    await expect(
      await body.findByRole("button", { name: "添加并合并" }),
    ).toBeInTheDocument();
  },
};
