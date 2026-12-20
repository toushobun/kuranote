import { z } from "@hono/zod-openapi";

import { accountTypes } from "internal/account";
import { transactionAttachmentLimits } from "config/transactionAttachmentLimits";
import type {
  ImportJobPhotoRef,
  ImportJobRowOrigin,
} from "internal/dataImport/entity/importJob";
import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";
import {
  dataImportErrorCodes,
  type DataImportErrorCode,
} from "internal/dataImport/errors";
import {
  importCurrencyPattern,
  importJobMaxPhotoChunks,
  importJobMaxUnits,
  importHolderMappingSchema,
  importNameMaxLength,
  importNoteMaxLength,
  type ImportHolderMapping,
} from "internal/dataImport/schema";
import { getImportIncomeLinkFieldIssue } from "internal/dataImport/util/importIncomeLinks";
import { validateImportPayments } from "internal/dataImport/util/validateImportPayments";
import { parseImportAmount } from "internal/dataImport/util/parseImportAmount";
import { parseImportDate } from "internal/dataImport/util/parseImportDate";
import {
  invalid,
  valid,
  type ValidationResult,
} from "internal/shared/schema/formValidation";

/** 浏览器上传的 `units.json`：后台导入（#1242）按这份内容逐批执行。 */
export type ImportJobPayload = {
  holderMapping: ImportHolderMapping;
  timeZoneOffsetMinutes: number;
  units: ImportJobPayloadUnit[];
};

export type ImportJobPayloadUnit = {
  /** 浏览器压缩照片失败：这一笔不导入，记为失败。 */
  photoFailed: boolean;
  photos: ImportJobPhotoRef[];
  rowOrigins: ImportJobRowOrigin[] | null;
  unit: ImportExecutionUnit;
};

const nameSchema = z.string().min(1).max(importNameMaxLength);
const holderSchema = z.string().min(1).max(importNameMaxLength).nullable();
const currencySchema = z.string().regex(importCurrencyPattern);
const accountTypeSchema = z.enum(accountTypes);
const noteSchema = z.string().max(importNoteMaxLength).nullable();
const amountSchema = z.number().finite().nonnegative();
const rowNumberSchema = z.number().int().positive();
const transactionAtSchema = z
  .string()
  .refine((value) => parseImportDate(value).ok);

const incomeExpenseRowSchema = z
  .object({
    payments: z
      .array(
        z.object({
          accountCurrency: currencySchema,
          accountHolder: holderSchema,
          accountName: nameSchema,
          accountType: accountTypeSchema,
          amount: z
            .string()
            .refine((text) => parseImportAmount(text).ok)
            .nullable(),
        }),
      )
      .min(1),
    amount: amountSchema,
    billRef: z.string().max(200).nullable(),
    childCategoryName: nameSchema.nullable(),
    merchantName: nameSchema.nullable(),
    merchantTag: nameSchema.nullable(),
    note: noteSchema,
    parentCategoryName: nameSchema,
    rowNumber: rowNumberSchema,
    transactionAt: transactionAtSchema,
    transactionType: z.enum(["expense", "income"]),
    pendingReimbursement: z.boolean().optional(),
    originalExpenseRow: rowNumberSchema.optional(),
    isLinkTarget: z.boolean().optional(),
  })
  .refine(
    (row) =>
      getImportIncomeLinkFieldIssue(row) === null &&
      (!row.isLinkTarget || row.transactionType === "expense"),
  );

const transferRowSchema = z.object({
  amount: amountSchema,
  fromAccountCurrency: currencySchema,
  fromAccountHolder: holderSchema,
  fromAccountName: nameSchema,
  fromAccountType: accountTypeSchema,
  note: noteSchema,
  rowNumber: rowNumberSchema,
  toAccountCurrency: currencySchema,
  toAccountHolder: holderSchema,
  toAccountName: nameSchema,
  toAccountType: accountTypeSchema,
  transactionAt: transactionAtSchema,
});

/**
 * 同一交易组的所有明细必须共享账户、商家、日期、备注（`groupIncomeExpenseRows`
 * 保证浏览器端产出的分组满足这一点），且 rowNumbers 与明细一一对应。服务端只读取首条明细
 * 的共享字段，这里复核以免请求把不一致的明细并入同一笔交易。
 */
const sharedGroupKeys = [
  "payments",
  "billRef",
  "merchantName",
  "merchantTag",
  "note",
  "transactionAt",
] as const;

function isConsistentGroup(group: {
  items: z.infer<typeof incomeExpenseRowSchema>[];
  rowNumbers: number[];
}) {
  const [first] = group.items;
  return (
    group.items.length > 0 &&
    group.rowNumbers.length === group.items.length &&
    group.items.every(
      (item, index) =>
        item.rowNumber === group.rowNumbers[index] &&
        sharedGroupKeys.every(
          (key) => JSON.stringify(item[key]) === JSON.stringify(first[key]),
        ),
    )
  );
}

const executionUnitSchema = z.discriminatedUnion("kind", [
  z.object({
    group: z
      .object({
        items: z.array(incomeExpenseRowSchema).min(1),
        rowNumbers: z.array(rowNumberSchema).min(1),
      })
      .refine(isConsistentGroup)
      .refine(
        (group) =>
          group.items.length > 0 &&
          group.items.every(
            (item) =>
              item.payments.length > 0 &&
              (item.payments.length > 1 || item.payments[0].amount === null),
          ) &&
          validateImportPayments(group.items) === null,
      ),
    kind: z.literal("incomeExpense"),
  }),
  z.object({ kind: z.literal("transfer"), row: transferRowSchema }),
  z.object({
    kind: z.literal("balanceAdjustment"),
    row: z.object({
      accountCurrency: currencySchema,
      accountHolder: holderSchema,
      accountName: nameSchema,
      accountType: accountTypeSchema,
      amount: z
        .number()
        .finite()
        .refine(
          (value) =>
            Math.abs(value) < 1e12 &&
            parseImportAmount(String(value), {
              allowNegative: true,
              allowZero: false,
            }).ok,
        ),
      note: noteSchema,
      rowNumber: rowNumberSchema,
      transactionAt: transactionAtSchema,
    }),
  }),
]);

const byteRangeSchema = z.tuple([
  z.number().int().nonnegative(),
  z.number().int().positive().max(transactionAttachmentLimits.maxBytes),
]);

const photoRefSchema = z.object({
  chunk: z
    .number()
    .int()
    .nonnegative()
    .max(importJobMaxPhotoChunks - 1),
  full: byteRangeSchema,
  height: z.number().int().positive(),
  thumbnail: byteRangeSchema,
  width: z.number().int().positive(),
});

const payloadSchema = z.object({
  holderMapping: importHolderMappingSchema,
  timeZoneOffsetMinutes: z.number().int().min(-840).max(840),
  units: z
    .array(
      z
        .object({
          photoFailed: z.boolean(),
          photos: z
            .array(photoRefSchema)
            .max(transactionAttachmentLimits.maxCount),
          rowOrigins: z
            .array(
              z.object({
                rowNumber: rowNumberSchema,
                sheetLabel: z.string().min(1).max(importNameMaxLength),
              }),
            )
            .nullable(),
          unit: executionUnitSchema,
        })
        // 照片只能挂在收支单元上。
        .refine(
          (entry) =>
            (entry.photos.length === 0 && !entry.photoFailed) ||
            entry.unit.kind === "incomeExpense",
        ),
    )
    .min(1)
    .max(importJobMaxUnits),
});

/**
 * 解析并复核浏览器上传的导入内容：结构、行号与交易组一致性都在服务端重新校验。
 * 成员与待邀请成员是否属于当前账本、能否新建待邀请成员由执行 Service 校验。
 */
export function parseImportJobPayload(
  json: unknown,
): ValidationResult<ImportJobPayload, DataImportErrorCode> {
  const parsed = payloadSchema.safeParse(json);
  return parsed.success
    ? valid(parsed.data)
    : invalid(dataImportErrorCodes.executionInvalid);
}
