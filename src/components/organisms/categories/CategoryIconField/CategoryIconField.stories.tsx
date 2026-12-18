import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { userEvent, within } from "storybook/test";

import { CategoryIconField } from "./CategoryIconField";

const meta = {
  title: "Organisms/Categories/CategoryIconField",
  component: CategoryIconField,
  args: { onChange: () => {}, value: "noodles" },
  render: function CategoryIconFieldStory() {
    const [value, setValue] = useState("noodles");

    return <CategoryIconField onChange={setValue} value={value} />;
  },
} satisfies Meta<typeof CategoryIconField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "分类图标选择器",
};

export const Grouped: Story = {
  name: "分类图标小弹窗分组浏览",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "选择图标" }),
    );
  },
};
