import { z } from "@hono/zod-openapi";

import type { ImportSheetKind } from "internal/dataImport/entity/importSheetKind";
import { ledgerPlaceholderMemberNameMaxLength } from "internal/ledger";

export type ImportColumnDef = {
  name: string;
  required: boolean;
};

/** 「收支」sheet 的付款相关列，导入继承判断与导出共用。 */
export const incomeExpensePaymentColumnNames = {
  account: "账户",
  accountHolder: "账户持有人",
  accountCurrency: "账户币种",
  accountType: "账户类型",
  paymentAmount: "付款金额",
} as const;

export const incomeExpensePaymentColumns = Object.values(
  incomeExpensePaymentColumnNames,
);

/** 「收支」sheet 列定义，顺序仅用于模板说明展示，解析时按列名匹配、不要求顺序。 */
export const incomeExpenseColumns: ImportColumnDef[] = [
  { name: "账单关联", required: false },
  { name: "日期", required: true },
  { name: "记账人", required: false },
  { name: "商家分类", required: false },
  { name: "商家", required: false },
  { name: "交易类型", required: true },
  { name: "一级分类", required: true },
  { name: "二级分类", required: false },
  { name: incomeExpensePaymentColumnNames.account, required: true },
  { name: incomeExpensePaymentColumnNames.accountHolder, required: false },
  { name: incomeExpensePaymentColumnNames.accountCurrency, required: true },
  { name: incomeExpensePaymentColumnNames.accountType, required: true },
  { name: "金额", required: true },
  { name: "待报销", required: false },
  { name: "原支出行", required: false },
  { name: incomeExpensePaymentColumnNames.paymentAmount, required: false },
  { name: "备注", required: false },
];

/** 仅在导出照片时追加，导入时识别为合法的可选图片列。 */
export const incomeExpensePhotoColumnNames = [
  "照片1",
  "照片2",
  "照片3",
  "照片4",
  "照片5",
] as const;
export const incomeExpensePhotoColumns: ImportColumnDef[] =
  incomeExpensePhotoColumnNames.map((name) => ({ name, required: false }));

/** 「转账」sheet 列定义。 */
export const transferColumns: ImportColumnDef[] = [
  { name: "交易类型", required: true },
  { name: "日期", required: true },
  { name: "记账人", required: false },
  { name: "转出账户", required: true },
  { name: "转出账户币种", required: true },
  { name: "转出账户持有人", required: false },
  { name: "转出账户类型", required: true },
  { name: "转入账户", required: true },
  { name: "转入账户币种", required: true },
  { name: "转入账户持有人", required: false },
  { name: "转入账户类型", required: true },
  { name: "金额", required: true },
  { name: "到账金额", required: false },
  { name: "手续费", required: false },
  { name: "备注", required: false },
];

/** 「余额变更」sheet 列定义：金额为带符号的余额差值。 */
export const balanceAdjustmentColumns: ImportColumnDef[] = [
  { name: "交易类型", required: true },
  { name: "日期", required: true },
  { name: "记账人", required: false },
  { name: "账户", required: true },
  { name: "账户币种", required: true },
  { name: "账户持有人", required: false },
  { name: "账户类型", required: true },
  { name: "金额", required: true },
  { name: "备注", required: false },
];

export const importColumnsBySheetKind: Record<
  ImportSheetKind,
  ImportColumnDef[]
> = {
  balanceAdjustment: balanceAdjustmentColumns,
  incomeExpense: incomeExpenseColumns,
  transfer: transferColumns,
};

/**
 * 「收支」表里「账单关联」分组共用的字段：一组账单关联记录里只有第一次出现
 * 的行提供真实值，后续行必须填字面 `-` 继承首行的值，或原样复述首行内容。
 * 「记账人」列本身不会被读取（见 `recorderColumnHint`），不参与共享字段
 * 一致性校验，因此不在此列表中。
 */
export const incomeExpenseSharedColumns = [
  "日期",
  ...incomeExpensePaymentColumns,
  "商家",
  "商家分类",
  "备注",
] as const;

export type IncomeExpenseSharedColumn =
  (typeof incomeExpenseSharedColumns)[number];

/** 「收支」表里每一行都要各自单独填写、不受「账单关联」共享规则影响的字段。 */
export const incomeExpenseRepeatableColumns = [
  "一级分类",
  "二级分类",
  "交易类型",
  "金额",
  "待报销",
  "原支出行",
] as const;

export const incomeExpenseTypeValues = ["支出", "收入"] as const;
export const transferTypeValue = "转账";
export const balanceAdjustmentTypeValue = "余额变更";

export const importNoteMaxLength = 2000;

/**
 * 后台导入（#1242）每批执行的单元数；每批结束都会写入进度。
 * 带照片的批次一批 100 笔要 40 秒以上，进度页长时间不动，所以一批 20 笔。
 */
export const importBatchSize = 20;

/**
 * 后台导入执行入口（app/api/import-jobs/[jobId]/run）的 maxDuration（秒）。
 * route 的 maxDuration 必须写字面量，改这里时要一起改。
 */
export const importJobRunMaxDurationSeconds = 300;

/** 一次导入最多的执行单元数。 */
export const importJobMaxUnits = 50000;
/**
 * 「下载失败的行」文件（#1242）最后一列的失败原因。改好后直接导入这份文件，
 * 导入时忽略这一列，不当作写错的列名。
 */
export const importFailureReasonColumnName = "失败原因";

/** 临时问题失败的单元自动重试的次数（不含第一次执行）。 */
export const importJobAutoRetryCount = 2;

/** 压缩后的照片按块上传，每块不超过 Storage 单文件上限（50MiB）。 */
export const importJobPhotoChunkMaxBytes = 45 * 1024 * 1024;
export const importJobMaxPhotoChunks = 100;

/** 浏览器上传导入内容的私有 bucket；路径为 `<user_id>/<job_id>/<文件名>`。 */
/** 导入记录保留天数（之后由定时任务清理，记录本身不受影响）。 */
export const importJobHistoryDays = 30;

/** 导入结束后多少分钟内可以撤回（与数据库 import_job_undo_available 一致）。 */
export const importJobUndoWindowMinutes = 30;

/** 撤回这次导入时每次请求删除的笔数（避免单次数据库语句超时）。 */
export const importJobUndoBatchSize = 100;

export const importJobFileBucket = "import-job-files";
export const importJobPayloadFileName = "units.json";

export function importJobPhotoChunkFileName(chunk: number) {
  return `photos-${chunk}.bin`;
}

/** 浏览器端解析文件前的大小上限；文件不会上传到服务器，只受浏览器内存约束。 */
export const maxImportFileSizeBytes = 300 * 1024 * 1024;
export const importCurrencyPattern = /^[A-Za-z]{3}$/;

/** 账户、商家、分类、持有人等名称单元格的最大长度，客户端提交的行数据与映射共用。 */
export const importNameMaxLength = 200;

/** 持有人映射最多携带的姓名数；只有无法唯一匹配成员的姓名需要映射。 */
export const importHolderMappingMaxEntries = 500;

/**
 * 持有人映射的一个取值，四种意图互斥：真实成员、无持有人、现有待邀请成员（按 ID），
 * 以及待创建的待邀请成员（只是意图，执行时才批量创建或复用）。
 * 多余或冲突的字段一律拒绝。
 */
const importHolderMappingValueSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("member"), userId: z.string().uuid() }),
  z.strictObject({ kind: z.literal("none") }),
  z.strictObject({
    kind: z.literal("placeholder"),
    placeholderId: z.string().uuid(),
  }),
  z.strictObject({
    displayName: z
      .string()
      .max(ledgerPlaceholderMemberNameMaxLength)
      .refine((value) => value.trim().length > 0),
    kind: z.literal("newPlaceholder"),
  }),
]);

/**
 * 文件里的持有人姓名 → 映射取值。映射里没有的姓名仍按显示名精确匹配账本成员，
 * 与显式选择「无持有人」含义不同。新建待邀请成员只能沿用文件里的姓名，不能改名。
 */
export const importHolderMappingSchema = z
  .record(
    z.string().min(1).max(importNameMaxLength),
    importHolderMappingValueSchema,
  )
  .refine(
    (mapping) => Object.keys(mapping).length <= importHolderMappingMaxEntries,
  )
  .refine((mapping) =>
    Object.entries(mapping).every(
      ([name, value]) =>
        value.kind !== "newPlaceholder" || value.displayName === name,
    ),
  );

export type ImportHolderMappingValue = z.infer<
  typeof importHolderMappingValueSchema
>;

export type ImportHolderMapping = z.infer<typeof importHolderMappingSchema>;

/** 已解析的映射取值：新建意图已经换成现有待邀请成员的 ID。 */
export type ResolvedImportHolderMappingValue = Exclude<
  ImportHolderMappingValue,
  { kind: "newPlaceholder" }
>;
