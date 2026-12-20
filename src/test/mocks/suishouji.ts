import ExcelJS from "exceljs";

import type {
  SuishoujiIncomeExpenseRow,
  SuishoujiNoteMerchantGroup,
  SuishoujiSimilarMerchantGroup,
  SuishoujiTransferRow,
} from "internal/dataImport";

/** 随手记导出文件各表的真实表头（2026-12 样本）。 */
const headers = {
  支出: [
    "交易类型",
    "日期",
    "一级分类",
    "二级分类",
    "支出账户",
    "账户币种",
    "金额",
    "成员",
    "商家",
    "项目分类",
    "项目",
    "记账人",
    "备注",
    "图片1",
    "图片2",
  ],
  收入: [
    "交易类型",
    "日期",
    "一级分类",
    "二级分类",
    "收入账户",
    "账户币种",
    "金额",
    "成员",
    "商家",
    "项目分类",
    "项目",
    "记账人",
    "备注",
    "图片1",
  ],
  转账: [
    "交易类型",
    "日期",
    "一级分类",
    "二级分类",
    "转出账户",
    "转入账户",
    "账户币种",
    "金额",
    "成员",
    "商家",
    "项目分类",
    "项目",
    "记账人",
    "备注",
    "图片1",
  ],
  余额变更: [
    "交易类型",
    "日期",
    "一级分类",
    "二级分类",
    "账户1",
    "账户2",
    "账户币种",
    "金额",
    "成员",
    "商家",
    "项目分类",
    "项目",
    "记账人",
    "备注",
  ],
  负债变更: [
    "交易类型",
    "日期",
    "一级分类",
    "二级分类",
    "账户1",
    "账户2",
    "账户币种",
    "金额",
    "成员",
    "商家",
    "项目分类",
    "项目",
    "记账人",
    "备注",
  ],
} as const;

export type SuishoujiMockSheet = keyof typeof headers;

export type SuishoujiMockRow = Record<string, string | number> & {
  /** 贴在「图片1」「图片2」…格子里的浮动图片张数。 */
  photos?: number;
};

const defaults: Record<SuishoujiMockSheet, Record<string, string | number>> = {
  支出: {
    一级分类: "饮食",
    二级分类: "外食",
    支出账户: "现金",
    账户币种: "JPY",
    金额: 1000,
  },
  收入: {
    一级分类: "职业收入",
    二级分类: "工资",
    收入账户: "现金",
    账户币种: "JPY",
    金额: 1000,
  },
  转账: { 转出账户: "现金", 转入账户: "银行卡", 账户币种: "JPY", 金额: 1000 },
  余额变更: { 账户1: "现金", 账户币种: "JPY", 金额: 100 },
  负债变更: { 账户1: "信用卡", 账户币种: "JPY", 金额: -100 },
};

/** 生成与随手记导出结构相同的 xlsx（测试与 Story 共用）。 */
export async function buildSuishoujiXlsx(
  sheets: Partial<Record<SuishoujiMockSheet, SuishoujiMockRow[]>>,
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const image = workbook.addImage({ base64: "/9j/2Q==", extension: "jpeg" });
  for (const [sheet, rows] of Object.entries(sheets) as [
    SuishoujiMockSheet,
    SuishoujiMockRow[],
  ][]) {
    const header: readonly string[] = headers[sheet];
    const worksheet = workbook.addWorksheet(sheet);
    worksheet.addRow([...header]);
    rows.forEach(({ photos = 0, ...row }, index) => {
      const values: Record<string, string | number> = {
        交易类型: sheet,
        日期: `2026-12-${String((index % 28) + 1).padStart(2, "0")} 12:00:00`,
        ...defaults[sheet],
        ...row,
      };
      worksheet.addRow(header.map((column) => values[column] ?? null));
      for (let photo = 0; photo < photos; photo += 1) {
        const col = header.indexOf(`图片${photo + 1}`);
        worksheet.addImage(image, {
          tl: { col, row: index + 1 },
          br: { col: col + 1, row: index + 2 },
          editAs: "twoCell",
        } as unknown as Parameters<typeof worksheet.addImage>[1]);
      }
    });
  }
  return (await workbook.xlsx.writeBuffer()) as unknown as ArrayBuffer;
}

/** 「备注里的商家」抽屉的示例分组（测试与 Story 共用）。 */
export const suishoujiNoteMerchantGroups: SuishoujiNoteMerchantGroup[] = [
  {
    example: { note: "肯德基", restNote: "" },
    key: "肯德基",
    known: true,
    merchantName: "肯德基",
    rowCount: 12,
  },
  {
    example: { note: "ニトリ 桌子", restNote: "桌子" },
    key: "ニトリ",
    known: true,
    merchantName: "ニトリ",
    rowCount: 4,
  },
  {
    example: { note: "新天地，雪糕", restNote: "雪糕" },
    key: "新天地",
    known: false,
    merchantName: "新天地",
    rowCount: 4,
  },
  {
    example: { note: "鹤桥商业街 猪蹄", restNote: "猪蹄" },
    key: "鹤桥商业街",
    known: false,
    merchantName: "鹤桥商业街",
    rowCount: 2,
  },
];

/** 认识的商家默认采用。 */
export const suishoujiKnownNoteMerchants = new Map(
  suishoujiNoteMerchantGroups
    .filter((group) => group.known)
    .map((group) => [group.key, group.merchantName]),
);

/** 没有商家的随手记收支行（测试与 Story 共用）。 */
export function makeSuishoujiNoMerchantRows(
  count: number,
): SuishoujiIncomeExpenseRow[] {
  return Array.from({ length: count }, (_, index) => ({
    account: { currency: "JPY", name: "现金" },
    amount: String(100 * (index + 1)),
    childCategoryName: "外食",
    dateText: `2026-12-${String((index % 28) + 1).padStart(2, "0")} 12:00:00`,
    merchant: "",
    note: index % 2 ? "午饭" : "",
    origin: { rowNumber: index + 2, sheet: "支出" },
    parentCategoryName: "饮食",
    photos: [],
    project: "",
    type: "expense",
  }));
}

/** 跨币种转账示例（测试与 Story 共用）。 */
export const suishoujiCrossCurrencyTransfers: SuishoujiTransferRow[] = [
  {
    amount: "64900",
    dateText: "2026-08-04 13:51:51",
    fromAccount: { currency: "JPY", name: "📗 Amazon" },
    merchant: "",
    note: "",
    origin: { rowNumber: 31, sheet: "转账" },
    project: "",
    toAccount: { currency: "CNY", name: "🔵 微信" },
  },
  {
    amount: "26430",
    dateText: "2026-04-30 10:06:29",
    fromAccount: { currency: "JPY", name: "📕 Debit" },
    merchant: "",
    note: "",
    origin: { rowNumber: 64, sheet: "转账" },
    project: "",
    toAccount: { currency: "THB", name: "💴 泰铢现金" },
  },
];

/** 写法相近的商家组（#1238）。 */
export const suishoujiSimilarMerchantGroups: SuishoujiSimilarMerchantGroup[] = [
  {
    key: "西松屋",
    names: [
      { existing: true, name: "西松屋", rowCount: 38 },
      { existing: false, name: "西松屋1", rowCount: 12 },
    ],
  },
  {
    key: "鹤桥商店街",
    names: [
      { existing: false, name: "鹤桥商店街", rowCount: 2 },
      { existing: false, name: "鹤桥商店街1", rowCount: 1 },
    ],
  },
];
