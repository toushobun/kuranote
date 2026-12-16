import {
  offsetEntry,
  offsetItemsOptions,
} from "test/mocks/transactionOffsetEntry";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, userEvent, within } from "storybook/test";
import { fetchDailyLinkExchangeRate } from "utils/fetchDailyLinkExchangeRate";
import { pressItemAmountKey } from "test/transactionAmountDrawer";
import {
  transactionEntryStoryDecorators,
  openMerchantStoryDrawer,
  receiptCreationStoryDecorator,
} from "organisms/transactions/transactionStepFlowStoryUtils";
import { receiptItemsOptions } from "test/mocks/transactionReceipt";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { NewTransactionStepFlow } from "./NewTransactionStepFlow";

// Storybook 没有推荐查询 API：选商家后的建议按读取失败处理（按没有记录）。
const meta = {
  title: "Templates/Transactions/NewTransactionStepFlow",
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
  parameters: { viewport: { defaultViewport: "mobile2" } },
} satisfies Meta<typeof NewTransactionStepFlow>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "从商家记账（打开即空小票）" };

export const NoFrequentMerchants: Story = {
  name: "常用商家为空（含获取失败）",
  args: { frequentMerchants: [] },
  play: async ({ canvasElement }) => {
    await openMerchantStoryDrawer(canvasElement);
  },
};

export const NewMerchantWithoutHistory: Story = {
  name: "无记录商家（直接显示空小票）",
  play: async ({ canvasElement }) => {
    const body = await openMerchantStoryDrawer(canvasElement);
    const merchant = await body.findByRole("button", { name: "新开商家" });
    await userEvent.click(merchant);
    const addItem = await body.findByRole("button", { name: "添加明细" });
    const itemsLoading = body.queryByText("正在按习惯准备明细…");
    const paymentsLoading = body.queryByText("正在读取常用账户…");
    await expect(addItem).toBeVisible();
    await expect(itemsLoading).not.toBeInTheDocument();
    await expect(paymentsLoading).not.toBeInTheDocument();
  },
};

export const Transfer: Story = {
  name: "账户周转（同一外框，可切回从商家记账）",
  args: { initialMethod: "transfer" },
};

export const RetainedDrafts: Story = {
  name: "切换方式后保留草稿",
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const click = async (name: string) =>
      userEvent.click(await body.findByRole("button", { name }));
    await click("修改备注：添加备注");
    await userEvent.type(
      await body.findByRole("textbox", { name: "备注" }),
      "周末采购",
    );
    await click("完成");
    await click("切换方式");
    await click("账户周转");
    await click("切换方式");
    await click("从商家记账");
    await expect(
      await body.findByRole("button", { name: "修改备注：周末采购" }),
    ).toBeVisible();
  },
};

export const OffsetSingle: Story = {
  name: "从旧记录退款：单明细与来源提示",
  args: {
    offsetEntry: { ...offsetEntry, candidates: [offsetEntry.candidates[0]] },
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true,
  },
};
export const OffsetMultiple: Story = {
  name: "从旧记录退款：多明细自动打开现有抽屉",
  args: {
    offsetEntry,
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true,
  },
};

export const OffsetCrossCurrency: Story = {
  name: "从旧记录退款：跨币种抵消后剩余金额可手动结清",
  args: {
    offsetEntry: { ...offsetEntry, candidates: [offsetEntry.candidates[0]] },
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true,
  },
  beforeEach() {
    mocked(fetchDailyLinkExchangeRate).mockResolvedValue({
      rate: 24.1298,
      rateDate: "2026-12-11",
    });
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      await body.findByRole("button", { name: "更换收款账户 1" }),
    );
    await userEvent.click(
      await body.findByRole("radio", { name: "招商银行卡 CNY" }),
    );
    await userEvent.click(
      await body.findByRole("button", {
        name: "修改明细 1 金额：+ ¥3,280",
      }),
    );
    pressItemAmountKey("清空");
    pressItemAmountKey("1");
    pressItemAmountKey("3");
    pressItemAmountKey("5");
    pressItemAmountKey("确定");
    // 没超过原支出剩余：整笔算抵消，不显示「（折 …）」（#1196）。
    await expect(await body.findByText("抵消原支出 ¥3,258")).toBeVisible();
    await expect(
      await body.findByText(
        (_, element) => element?.textContent === "抵消支出 ¥135",
      ),
    ).toBeVisible();
    const manualSettle = await body.findByRole("switch", { name: "手动结清" });
    await expect(manualSettle).not.toBeChecked();
    await userEvent.click(manualSettle);
    await expect(manualSettle).toBeChecked();
  },
};
