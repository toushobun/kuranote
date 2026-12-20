import { makeBalanceAdjustmentTable } from "test/mocks/dataImport";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ExcelJS from "exceljs";
import { userEvent, within } from "storybook/test";

import type {
  CreateImportJobAction,
  StartImportJobAction,
} from "types/dataImport";
import { DataImportTemplate } from "./DataImport";

const incomeExpenseHeader = [
  "账单关联",
  "日期",
  "记账人",
  "商家分类",
  "商家",
  "交易类型",
  "一级分类",
  "二级分类",
  "账户",
  "账户持有人",
  "账户币种",
  "账户类型",
  "金额",
  "备注",
];

function incomeExpenseRow(amount: string) {
  return [
    "",
    "2026-09-17 10:00:00",
    "",
    "",
    "便利店",
    "支出",
    "餐饮",
    "午餐",
    "现金",
    "",
    "JPY",
    "现金",
    amount,
    "",
  ];
}

// 「检查格式」在浏览器端真实解析文件，因此 Story 也现场生成真实的 xlsx。
async function buildXlsxFile(
  amounts: string[],
  options: {
    includeBalanceAdjustment?: boolean;
    pendingReimbursement?: boolean;
  } = {},
) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("收支");
  worksheet.addRow([...incomeExpenseHeader, "待报销"]);
  for (const amount of amounts) {
    worksheet.addRow([
      ...incomeExpenseRow(amount),
      options.pendingReimbursement ? "是" : "",
    ]);
  }
  if (options.includeBalanceAdjustment) {
    const table = makeBalanceAdjustmentTable([
      { 金额: "1000" },
      { 金额: "-25" },
    ]);
    const sheet = workbook.addWorksheet(table.sourceName);
    sheet.addRow(table.headerRow);
    table.rows.forEach((row) => sheet.addRow(row.cells));
  }
  return new File([await workbook.xlsx.writeBuffer()], "demo.xlsx");
}

async function selectImportFile(canvasElement: HTMLElement, file: File) {
  const canvas = within(canvasElement);
  await userEvent.upload(canvas.getByLabelText("选择文件"), file);
}

// Story 里不真的上传：建任务一直停在「准备导入」。
const pendingCreateJobAction: CreateImportJobAction = () =>
  new Promise(() => {});
const startJobAction: StartImportJobAction = async () => ({});

const meta = {
  title: "Templates/Settings/DataImportTemplate",
  component: DataImportTemplate,
  args: {
    createJobAction: pendingCreateJobAction,
    holderMembers: [],
    ledgerId: "00000000-0000-4000-8000-000000000032",
    startJobAction,
    transactionItemSpecialStatusEnabled: true,
  },
} satisfies Meta<typeof DataImportTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "默认（未选择文件）",
};

export const CheckPassed: Story = {
  name: "格式检查通过",
  play: async ({ canvasElement }) => {
    await selectImportFile(
      canvasElement,
      await buildXlsxFile(["1200", "35.5"]),
    );
  },
};

export const EmptyFile: Story = {
  name: "只有表头，无可导入记录",
  play: async ({ canvasElement }) => {
    await selectImportFile(canvasElement, await buildXlsxFile([]));
  },
};

export const CheckFailed: Story = {
  name: "格式检查未通过",
  play: async ({ canvasElement }) => {
    await selectImportFile(canvasElement, await buildXlsxFile(["abc"]));
  },
};

export const SpecialStatusDisabled: Story = {
  name: "账本未开启退款报销，阻止导入",
  args: { transactionItemSpecialStatusEnabled: false },
  play: async ({ canvasElement }) => {
    await selectImportFile(
      canvasElement,
      await buildXlsxFile(["1200"], { pendingReimbursement: true }),
    );
  },
};

export const BalanceAdjustmentCheckPassed: Story = {
  name: "包含余额变更的格式检查通过态",
  play: async ({ canvasElement }) => {
    await selectImportFile(
      canvasElement,
      await buildXlsxFile(["1200"], { includeBalanceAdjustment: true }),
    );
  },
};

export const Starting: Story = {
  name: "准备导入（上传中）",
  play: async ({ canvasElement }) => {
    await selectImportFile(canvasElement, await buildXlsxFile(["1200"]));
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "开始导入" }),
    );
  },
};

export const FormatDescription: Story = {
  name: "文件格式说明（含退款、报销关联）",
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("查看文件格式要求"));
  },
};
