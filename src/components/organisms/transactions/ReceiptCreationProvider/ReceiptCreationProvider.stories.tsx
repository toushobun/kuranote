import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { translate } from "i18n/translate";
import { NewTransactionStepFlow } from "templates/transactions/NewTransactionStepFlow";
import {
  transactionEntryStoryDecorators,
  openMerchantStoryDrawer,
  receiptCreationStoryDecorator,
} from "organisms/transactions/transactionStepFlowStoryUtils";
import { receiptItemsOptions } from "test/mocks/transactionReceipt";
import { flowFixture } from "test/mocks/transactionStepFlow";

const meta = {
  title: "Organisms/Transactions/ReceiptCreationProvider",
  component: NewTransactionStepFlow,
  decorators: [
    ...transactionEntryStoryDecorators,
    receiptCreationStoryDecorator,
  ],
  args: {
    action: async () => ({}),
    accountOptions: flowFixture.accounts,
    addPresetsAction: async () => ({}),
    categoryOptions: receiptItemsOptions.categoryOptions,
    frequentMerchants: flowFixture.frequentMerchants,
    ledgerId: "ledger-1",
    loadPresetsAction: async () => ({}),
    merchantOptions: flowFixture.merchants,
    merchantTags: flowFixture.merchantTags,
    multiAccountPaymentEnabled: true,
    transactionItemSpecialStatusEnabled: false,
  },
} satisfies Meta<typeof NewTransactionStepFlow>;
export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story["play"]>>[0];
async function openMerchant({ canvasElement }: Canvas) {
  const body = await openMerchantStoryDrawer(canvasElement);
  await userEvent.click(
    (await body.findAllByRole("button", { name: "新增商家" }))[0],
  );
}
async function openAccount({ canvasElement }: Canvas) {
  const body = await openMerchantStoryDrawer(canvasElement);
  await userEvent.click(
    (await body.findAllByRole("button", { name: "7-Eleven" }))[0],
  );
  await userEvent.click(
    await body.findByRole("button", { name: "添加付款账户" }),
  );
  await userEvent.click(await body.findByRole("button", { name: "新增账户" }));
}
async function saveCreation(context: Canvas, kind: "merchant" | "account") {
  if (kind === "merchant") await openMerchant(context);
  else await openAccount(context);
  const body = within(context.canvasElement.ownerDocument.body);
  const field = await body.findByLabelText(
    kind === "merchant" ? /商家名称/ : /账户名称/,
  );
  await userEvent.type(field, kind === "merchant" ? "全家" : "家庭现金");
  if (kind === "account")
    await userEvent.click(body.getByRole("radio", { name: "现金" }));
  await userEvent.click(
    body.getByRole("button", {
      name: kind === "merchant" ? "保存商家" : "保存账户",
    }),
  );
  const feedback = await body.findByRole("status");
  await expect(feedback).toHaveTextContent(
    kind === "merchant"
      ? translate("transactionStepFlow.flow.merchantCreated", { name: "全家" })
      : translate("transactionStepFlow.flow.accountCreated", {
          name: "家庭现金",
        }),
  );
  await expect(feedback).toBeVisible();
  await expect(feedback.closest(".MuiSnackbar-root")?.parentElement).toBe(
    context.canvasElement.ownerDocument.body,
  );
}
export const MerchantDialog: Story = {
  name: "全屏新增商家",
  play: openMerchant,
};
export const AccountDialog: Story = {
  name: "全屏新增账户",
  play: openAccount,
};
export const MerchantSaved: Story = {
  name: "新增商家后选中",
  play: (context) => saveCreation(context, "merchant"),
};
export const AccountSaved: Story = {
  name: "新增账户后选中",
  play: (context) => saveCreation(context, "account"),
};

export const MerchantUnsavedConfirmation: Story = {
  name: "全屏商家关闭时确认只覆盖当前层",
  play: async (context) => {
    await openMerchant(context);
    const body = within(context.canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByLabelText(/商家名称/), "商家草稿");
    await userEvent.click(
      body.getByRole("button", {
        name: translate("transactionStepFlow.flow.creationClose"),
      }),
    );
    const confirmation = await body.findByRole("dialog", { name: "尚未保存" });
    await expect(confirmation).toBeVisible();
    await expect(confirmation.closest(".MuiDialog-root")?.parentElement).toBe(
      context.canvasElement.ownerDocument.body,
    );
  },
};
