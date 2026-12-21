import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { CategoryMergeSection } from "./CategoryMergeSection";
import {
  categoryMergeRecordCounts,
  categoryMergeTree,
} from "./categoryMergeFixtures";

const meta = {
  title: "Organisms/Categories/CategoryMergeSection",
  component: CategoryMergeSection,
  args: {
    categories: categoryMergeTree,
    loadRecordCountsAction: async () => ({
      recordCounts: categoryMergeRecordCounts,
    }),
    mergeAction: () => {},
    mergePending: false,
    mergeState: {},
    source: categoryMergeTree[0].children[2],
  },
} satisfies Meta<typeof CategoryMergeSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Entry: Story = { name: "合并入口" };

export const Pick: Story = {
  name: "选择与哪个小分类合并",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "合并到其他小分类" }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await expect(
      await body.findByRole("button", { name: /^午餐58 笔记录/ }),
    ).toBeVisible();
  },
};

export const Confirm: Story = {
  name: "确认合并",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "合并到其他小分类" }),
    );
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      await body.findByRole("button", { name: /^午餐58 笔记录/ }),
    );
    await expect(await body.findByText("合并后保留")).toBeVisible();
  },
};
