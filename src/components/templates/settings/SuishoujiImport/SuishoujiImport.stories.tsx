import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import { buildSuishoujiXlsx } from "test/mocks/suishouji";
import type { DataImportBatchStateAction } from "types/dataImport";

import { SuishoujiImportTemplate } from "./SuishoujiImport";

const completedAction: DataImportBatchStateAction = async () => ({
  batch: {
    createdPlaceholderCount: 0,
    details: [
      {
        reason: "账户已归档，无法导入。",
        rowNumbers: [3],
        sheet: "incomeExpense",
        status: "failed",
      },
    ],
    failureCount: 1,
    holderMissingCount: 0,
    successCount: 4,
  },
});

// 「检查」在浏览器端真实解析文件，因此 Story 现场生成随手记格式的 xlsx。
async function selectSampleFile(canvasElement: HTMLElement) {
  const buffer = await buildSuishoujiXlsx({
    支出: [
      { 商家: "711", 支出账户: "📙 Rakuten", photos: 1 },
      { 备注: "肯德基", 支出账户: "🚙 ICOCA" },
      { 备注: "新天地，雪糕", 成员: "🔵鄧", 项目: "旅行" },
      { 备注: "" },
      { 商家: "西松屋1" },
      { 商家: "ローソン" },
      { 商家: "ローソン 2" },
    ],
    收入: [{ 收入账户: "📘 Debit", 商家: "株式会社" }],
    转账: [
      { 转出账户: "📘 Debit", 转入账户: "🚙 ICOCA" },
      { 转出账户: "📗 Amazon", 转入账户: "🔵 微信", 金额: 64900 },
    ],
    余额变更: [{ 账户1: "🔵 微信", 账户币种: "CNY", 金额: 12.5 }],
    负债变更: [{ 账户1: "📒 JCB" }],
  });
  await userEvent.upload(
    within(canvasElement).getByLabelText("选择文件"),
    new File([buffer], "随手记家庭账本20261219.xlsx"),
  );
  await within(canvasElement).findByText("可以导入");
}

const meta = {
  title: "Templates/Settings/SuishoujiImportTemplate",
  component: SuishoujiImportTemplate,
  args: {
    executeBatchAction: (async () => ({})) as DataImportBatchStateAction,
    knownMerchantNames: ["肯德基", "西松屋"],
    ledgerMerchantNames: ["西松屋"],
    loadDailyRate: async () => ({ rate: 0.0465, rateDate: "2026-12-01" }),
    prepareMerchantMergesAction: async () => ({}),
  },
} satisfies Meta<typeof SuishoujiImportTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "未选择文件" };

export const Checked: Story = {
  name: "检查完成",
  play: async ({ canvasElement }) => selectSampleFile(canvasElement),
};

export const FixInFile: Story = {
  name: "选「我去文件里补上商家」",
  play: async ({ canvasElement }) => {
    await selectSampleFile(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole("radio", {
        name: "先不导入，我去文件里补上商家",
      }),
    );
  },
};

export const NoteMerchantDrawer: Story = {
  name: "备注里的商家（抽屉）",
  play: async ({ canvasElement }) => {
    await selectSampleFile(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "从备注识别出商家：调整",
      }),
    );
  },
};

export const SimilarMerchantDrawer: Story = {
  name: "写法相近的商家（抽屉）",
  play: async ({ canvasElement }) => {
    await selectSampleFile(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "写法相近的商家：调整",
      }),
    );
  },
};

export const Completed: Story = {
  name: "导入完成（部分失败按原表行号显示）",
  args: { executeBatchAction: completedAction },
  play: async ({ canvasElement }) => {
    await selectSampleFile(canvasElement);
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "开始导入" }),
    );
  },
};
