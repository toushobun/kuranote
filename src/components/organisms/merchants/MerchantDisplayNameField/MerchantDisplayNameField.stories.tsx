import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { createMerchantAliasRow } from "@/test/mocks/merchants";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type { MerchantAlias } from "types/merchants";

import { MerchantDisplayNameField } from "./MerchantDisplayNameField";
import { useMerchantAliasDraft } from "./useMerchantAliasDraft";

function MerchantDisplayNameFieldStory({
  initialAliases,
}: {
  initialAliases: MerchantAlias[];
}) {
  const draft = useMerchantAliasDraft(initialAliases);
  return <MerchantDisplayNameField draft={draft} merchantName="LIFE超市" />;
}

const meta = {
  title: "Organisms/Merchants/MerchantDisplayNameField",
  component: MerchantDisplayNameFieldStory,
  args: { initialAliases: [] },
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
} satisfies Meta<typeof MerchantDisplayNameFieldStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewMerchant: Story = {
  name: "新增商家·添加别名",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole("button", { name: "管理显示名与别名" }),
    );
    await userEvent.type(
      await page.findByRole("textbox", { name: "输入新的别名" }),
      "来福",
    );
    await userEvent.click(page.getByRole("button", { name: "添加" }));
    await userEvent.click(
      page.getByRole("button", { name: "将来福设为展示名" }),
    );
    await userEvent.click(page.getByRole("button", { name: "确定" }));
    await expect(await canvas.findByDisplayValue("来福")).toBeInTheDocument();
  },
};

export const ExistingAliases: Story = {
  name: "编辑商家·已有别名",
  args: {
    initialAliases: [createMerchantAliasRow({ is_preferred: true })],
  },
};
