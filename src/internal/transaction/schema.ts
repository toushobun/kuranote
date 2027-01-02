import { z } from "@hono/zod-openapi";
import { transactionAttachmentLimits } from "config/transactionAttachmentLimits";
import {
  itemNoteCategoriesMaxNotes,
  transactionItemNoteMaxLength,
} from "config/transactionItemLimits";
import {
  parseTimeZoneOffsetMinutes,
  toTransactionTimestamp,
} from "internal/transaction/util/transactionTimestamp";
import {
  transactionErrorCodes,
  balanceAdjustmentErrorMessages,
  type TransactionValidationErrorCode,
  type UpdateTransactionValidationErrorCode,
  type VoidTransactionValidationErrorCode,
} from "internal/transaction/errors";
import {
  transactionTypes,
  type TransactionType,
} from "internal/transaction/entity/transactionType";
import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import { batchIdsSchema, parseBatchIds } from "internal/shared/schema/batchIds";
import {
  transactionFilterRecordTypes,
  transactionGroupByValues,
  unassignedAccountHolderId,
} from "internal/transaction/entity/transactionGrouping";
import {
  transactionSpecialStatuses,
  transactionWritableSpecialStatuses,
  type TransactionSpecialStatus,
} from "internal/transaction/entity/transactionSpecialStatus";
import { spendingSubjectKinds } from "internal/transaction/entity/spending";
import { getFormText } from "utils/formData";
import { receiptAiLimits } from "config/receiptAi";
import { receiptPaymentMethods } from "lib/receiptOcr/receiptPaymentMethod";

import {
  invalid,
  parseEnumValue,
  parseMoneyAmount,
  parseOptionalTextField,
  parseOptionalUuidText,
  parseRequiredUuidField,
  parseUuid,
  type ValidationResult,
  valid,
} from "internal/shared/schema/formValidation";

export type { TransactionValidationErrorCode };

const createTransactionTypeValues = [...transactionTypes, "transfer"] as const;

export type TransactionFormValues = {
  type: TransactionType;
  transactionAt: string;
  payments: TransactionPayment[];
  items: TransactionFormItemValues[];
  merchantId: string | null;
  note: string | null;
};

export type TransferTransactionFormValues = {
  type: "transfer";
  transactionAt: string;
  accountId: string;
  transferTargetAccountId: string;
  transferAmount: number;
  transferTargetAmount: number | null;
  transferFeeAmount: number | null;
  note: string | null;
};

export type CreateTransactionFormValues =
  | TransactionFormValues
  | TransferTransactionFormValues;

export type TransactionFormItemValues = {
  amount: number;
  categoryId: string;
  id?: string;
  refundedItemId?: string;
  reimbursementItemId?: string;
  specialStatus?: TransactionSpecialStatus | null;
  manuallySettled?: boolean;
  note?: string | null;
};

export type UpdateTransactionValues = TransactionFormValues & {
  transactionRecordId: string;
};

export type UpdateTransferTransactionValues = TransferTransactionFormValues & {
  transactionRecordId: string;
};

export type VoidTransactionValues = {
  transactionRecordId: string;
};

function parseTransactionAt(value: string, offsetMinutes: number) {
  return toTransactionTimestamp(value, offsetMinutes, "form");
}

function parseTransactionItems(
  formData: FormData,
): ValidationResult<
  TransactionFormItemValues[],
  TransactionValidationErrorCode
> {
  const categoryValues = formData.getAll("itemCategoryId");
  const amountValues = formData.getAll("itemAmount");
  const submittedPersistedIdValues = formData.getAll("itemPersistedId");
  const submittedSpecialStatusValues = formData.getAll("itemSpecialStatus");
  const submittedReimbursementValues = formData.getAll(
    "itemReimbursementItemId",
  );
  const submittedRefundValues = formData.getAll("itemRefundedItemId");
  const submittedManuallySettledValues = formData.getAll("itemManuallySettled");
  const submittedNoteValues = formData.getAll("itemNote");
  const specialStatusValues =
    submittedSpecialStatusValues.length === 0
      ? categoryValues.map(() => "")
      : submittedSpecialStatusValues;

  if (
    categoryValues.length === 0 ||
    categoryValues.length !== amountValues.length ||
    categoryValues.length !== specialStatusValues.length ||
    (submittedPersistedIdValues.length > 0 &&
      categoryValues.length !== submittedPersistedIdValues.length) ||
    (submittedReimbursementValues.length > 0 &&
      categoryValues.length !== submittedReimbursementValues.length) ||
    (submittedRefundValues.length > 0 &&
      categoryValues.length !== submittedRefundValues.length) ||
    (submittedManuallySettledValues.length > 0 &&
      categoryValues.length !== submittedManuallySettledValues.length) ||
    (submittedNoteValues.length > 0 &&
      categoryValues.length !== submittedNoteValues.length)
  ) {
    return invalid(transactionErrorCodes.amountInvalid);
  }

  const items: TransactionFormItemValues[] = [];

  for (const [index, categoryValue] of categoryValues.entries()) {
    const categoryResult = parseOptionalUuidText(
      String(categoryValue).trim(),
      transactionErrorCodes.categoryInvalid,
    );

    if (!categoryResult.ok || !categoryResult.value) {
      return invalid(transactionErrorCodes.categoryInvalid);
    }

    const amountResult = parseMoneyAmount(amountValues[index], {
      allowNegative: false,
      allowZero: true,
      error: transactionErrorCodes.amountInvalid,
    });

    if (!amountResult.ok) {
      return amountResult;
    }

    const persistedIdResult = parseOptionalUuidText(
      String(submittedPersistedIdValues[index] ?? "").trim(),
      transactionErrorCodes.categoryInvalid,
    );
    if (!persistedIdResult.ok) return persistedIdResult;

    const reimbursementItemIdResult = parseOptionalUuidText(
      String(submittedReimbursementValues[index] ?? "").trim(),
      transactionErrorCodes.reimbursementLinkInvalid,
    );
    if (!reimbursementItemIdResult.ok) return reimbursementItemIdResult;

    const refundedItemIdResult = parseOptionalUuidText(
      String(submittedRefundValues[index] ?? "").trim(),
      transactionErrorCodes.refundLinkInvalid,
    );
    if (!refundedItemIdResult.ok) return refundedItemIdResult;
    const manuallySettledText =
      submittedManuallySettledValues.length > 0
        ? String(submittedManuallySettledValues[index] ?? "").trim()
        : "";
    if (
      manuallySettledText !== "" &&
      manuallySettledText !== "true" &&
      manuallySettledText !== "false"
    ) {
      return invalid(transactionErrorCodes.specialStatusInvalid);
    }
    const manuallySettled = manuallySettledText === "true";
    const noteText = String(submittedNoteValues[index] ?? "").trim();
    if (noteText.length > transactionItemNoteMaxLength) {
      return invalid(transactionErrorCodes.itemNoteTooLong);
    }
    const specialStatusText = String(specialStatusValues[index] ?? "").trim();
    let specialStatus: TransactionSpecialStatus | null = null;
    if (specialStatusText) {
      if (
        !(transactionWritableSpecialStatuses as readonly string[]).includes(
          specialStatusText,
        )
      ) {
        return invalid(transactionErrorCodes.specialStatusInvalid);
      }
      specialStatus = specialStatusText as TransactionSpecialStatus;
    }

    items.push({
      amount: amountResult.value,
      categoryId: categoryResult.value,
      ...(persistedIdResult.value ? { id: persistedIdResult.value } : {}),
      ...(refundedItemIdResult.value
        ? { refundedItemId: refundedItemIdResult.value }
        : {}),
      ...(reimbursementItemIdResult.value
        ? { reimbursementItemId: reimbursementItemIdResult.value }
        : {}),
      ...(submittedSpecialStatusValues.length > 0 ? { specialStatus } : {}),
      ...(manuallySettledText !== "" ? { manuallySettled } : {}),
      ...(noteText ? { note: noteText } : {}),
    });
  }

  return valid(items);
}

/**
 * 普通记录的付款明细，两种提交形态互斥（同一信息只有一个来源）：
 * - 单账户：只提交 `accountId`，金额由 RPC 按明细推导；
 * - 多账户：只提交 `paymentAccountId[]` / `paymentAmount[]`（≥ 2 行，金额必填、
 *   ≥ 0、最多两位小数），不提交 `accountId`；两者同时出现视为账户不正确。
 * 重复账户、币种、合计等业务校验交给 `validateTransactionPayments`，这里只做结构解析。
 */
function parseTransactionPayments(
  formData: FormData,
): ValidationResult<TransactionPayment[], TransactionValidationErrorCode> {
  const paymentAccountIdValues = formData.getAll("paymentAccountId");
  if (paymentAccountIdValues.length === 0) {
    const accountIdResult = parseRequiredUuidField(
      formData,
      "accountId",
      transactionErrorCodes.accountInvalid,
    );
    if (!accountIdResult.ok) return accountIdResult;
    return valid([{ accountId: accountIdResult.value, amount: null }]);
  }

  const paymentAmountValues = formData.getAll("paymentAmount");
  if (
    formData.has("accountId") ||
    paymentAccountIdValues.length < 2 ||
    paymentAccountIdValues.length !== paymentAmountValues.length
  ) {
    return invalid(transactionErrorCodes.accountInvalid);
  }

  const payments: TransactionPayment[] = [];
  for (const [index, rawAccountId] of paymentAccountIdValues.entries()) {
    const accountIdResult = parseUuid(
      String(rawAccountId).trim(),
      transactionErrorCodes.accountInvalid,
    );
    if (!accountIdResult.ok) return accountIdResult;

    const rawAmount = paymentAmountValues[index];
    if (String(rawAmount ?? "").trim().length === 0) {
      return invalid(transactionErrorCodes.paymentAmountRequired);
    }
    const amountResult = parseMoneyAmount(rawAmount, {
      allowNegative: false,
      allowZero: true,
      error: transactionErrorCodes.amountInvalid,
    });
    if (!amountResult.ok) return amountResult;

    payments.push({
      accountId: accountIdResult.value,
      amount: String(amountResult.value),
    });
  }

  return valid(payments);
}

export function validateTransactionForm(
  formData: FormData,
): ValidationResult<
  CreateTransactionFormValues,
  TransactionValidationErrorCode
> {
  const typeResult = parseEnumValue(
    getFormText(formData, "type"),
    createTransactionTypeValues,
    transactionErrorCodes.typeInvalid,
  );

  if (!typeResult.ok) {
    return typeResult;
  }

  const offsetMinutes = parseTimeZoneOffsetMinutes(
    getFormText(formData, "timeZoneOffsetMinutes"),
  );

  if (offsetMinutes === null) {
    return invalid(transactionErrorCodes.dateInvalid);
  }

  const transactionAt = parseTransactionAt(
    getFormText(formData, "transactionAt"),
    offsetMinutes,
  );

  if (!transactionAt) {
    return invalid(transactionErrorCodes.dateInvalid);
  }

  if (typeResult.value === "transfer") {
    const accountIdResult = parseRequiredUuidField(
      formData,
      "accountId",
      transactionErrorCodes.accountInvalid,
    );

    if (!accountIdResult.ok) {
      return accountIdResult;
    }

    const targetAccountIdResult = parseRequiredUuidField(
      formData,
      "transferTargetAccountId",
      transactionErrorCodes.accountInvalid,
    );

    if (!targetAccountIdResult.ok) {
      return targetAccountIdResult;
    }

    if (targetAccountIdResult.value === accountIdResult.value) {
      return invalid(transactionErrorCodes.accountInvalid);
    }

    const transferAmountResult = parseMoneyAmount(
      formData.get("transferAmount"),
      {
        allowNegative: false,
        allowZero: false,
        error: transactionErrorCodes.amountInvalid,
      },
    );

    if (!transferAmountResult.ok) {
      return transferAmountResult;
    }
    const rawTargetAmount = String(
      formData.get("transferTargetAmount") ?? "",
    ).trim();
    const transferTargetAmountResult = rawTargetAmount
      ? parseMoneyAmount(rawTargetAmount, {
          allowNegative: false,
          allowZero: false,
          error: transactionErrorCodes.amountInvalid,
        })
      : valid(null);

    if (!transferTargetAmountResult.ok) return transferTargetAmountResult;
    const rawFeeAmount = String(formData.get("transferFeeAmount") ?? "").trim();
    const transferFeeAmountResult = rawFeeAmount
      ? parseMoneyAmount(rawFeeAmount, {
          allowNegative: false,
          allowZero: false,
          error: transactionErrorCodes.transferFeeAmountInvalid,
        })
      : valid(null);
    if (!transferFeeAmountResult.ok) return transferFeeAmountResult;
    const noteResult = parseOptionalTextField(
      formData,
      "note",
      2000,
      transactionErrorCodes.noteTooLong,
    );

    if (!noteResult.ok) {
      return noteResult;
    }

    return valid({
      accountId: accountIdResult.value,
      note: noteResult.value,
      transactionAt,
      transferAmount: transferAmountResult.value,
      transferTargetAmount: transferTargetAmountResult.value,
      transferFeeAmount: transferFeeAmountResult.value,
      transferTargetAccountId: targetAccountIdResult.value,
      type: "transfer",
    });
  }

  // 付款账户先于明细解析，账户错误的提示优先级与单账户时一致。
  const paymentsResult = parseTransactionPayments(formData);

  if (!paymentsResult.ok) {
    return paymentsResult;
  }

  const itemsResult = parseTransactionItems(formData);

  if (!itemsResult.ok) {
    return itemsResult;
  }

  // 商家可以留空（#1143 无商家记录）。
  const merchantIdResult = parseOptionalUuidText(
    getFormText(formData, "merchantId"),
    transactionErrorCodes.merchantInvalid,
  );

  if (!merchantIdResult.ok) {
    return merchantIdResult;
  }

  const noteResult = parseOptionalTextField(
    formData,
    "note",
    2000,
    transactionErrorCodes.noteTooLong,
  );

  if (!noteResult.ok) {
    return noteResult;
  }

  return valid({
    items: itemsResult.value,
    merchantId: merchantIdResult.value,
    note: noteResult.value,
    payments: paymentsResult.value,
    transactionAt,
    type: typeResult.value,
  });
}

export function validateUpdateTransactionForm(
  formData: FormData,
): ValidationResult<
  UpdateTransactionValues,
  UpdateTransactionValidationErrorCode
> {
  const transactionRecordIdResult = parseRequiredUuidField(
    formData,
    "transactionRecordId",
    transactionErrorCodes.updateInvalid,
  );

  if (!transactionRecordIdResult.ok) {
    return transactionRecordIdResult;
  }

  if (String(formData.get("type") ?? "").trim() === "transfer") {
    return invalid(transactionErrorCodes.updateInvalid);
  }

  const transactionResult = validateTransactionForm(formData);

  if (!transactionResult.ok) {
    return transactionResult;
  }

  // raw type=transfer 已提前拒绝；这里保留用于将 validateTransactionForm 的 union 返回值缩窄为普通交易。
  if (transactionResult.value.type === "transfer") {
    return invalid(transactionErrorCodes.updateInvalid);
  }

  return valid({
    ...transactionResult.value,
    transactionRecordId: transactionRecordIdResult.value,
  });
}

export function validateUpdateTransferTransactionForm(
  formData: FormData,
): ValidationResult<
  UpdateTransferTransactionValues,
  UpdateTransactionValidationErrorCode
> {
  const transactionRecordIdResult = parseRequiredUuidField(
    formData,
    "transactionRecordId",
    transactionErrorCodes.updateInvalid,
  );

  if (!transactionRecordIdResult.ok) {
    return transactionRecordIdResult;
  }

  if (String(formData.get("type") ?? "").trim() !== "transfer") {
    return invalid(transactionErrorCodes.updateInvalid);
  }

  const formResult = validateTransactionForm(formData);

  if (!formResult.ok) {
    return formResult;
  }

  // 已确认 type=transfer，这里用于收窄 union 类型。
  if (formResult.value.type !== "transfer") {
    return invalid(transactionErrorCodes.updateInvalid);
  }

  return valid({
    ...formResult.value,
    transactionRecordId: transactionRecordIdResult.value,
  });
}

export function validateVoidTransactionForm(
  formData: FormData,
): ValidationResult<VoidTransactionValues, VoidTransactionValidationErrorCode> {
  const transactionRecordIdResult = parseRequiredUuidField(
    formData,
    "transactionRecordId",
    transactionErrorCodes.voidInvalid,
  );

  if (!transactionRecordIdResult.ok) {
    return transactionRecordIdResult;
  }

  return valid({ transactionRecordId: transactionRecordIdResult.value });
}

// 与 parseMoneyAmount 的 `^-?\d+(\.\d{1,2})?$` 保持一致，避免 JSON 接口接受超过 2 位小数的金额。
const moneyAmountPrecisionPattern = /^-?\d+(\.\d{1,2})?$/;

function hasValidMoneyPrecision(value: number): boolean {
  return moneyAmountPrecisionPattern.test(String(value));
}

function addSameAccountTransferIssue(context: z.RefinementCtx) {
  context.addIssue({
    code: z.ZodIssueCode.custom,
    message: transactionErrorCodes.accountInvalid,
    path: ["transferTargetAccountId"],
  });
}

const transactionItemRequestSchema = z.object({
  amount: z
    .number()
    .nonnegative()
    .refine(hasValidMoneyPrecision, {
      message: transactionErrorCodes.amountInvalid,
    })
    .describe(
      "明细金额。「优惠抵扣」分类也传正数（抵扣了多少），保存后从支出里减去。",
    ),
  categoryId: z.string().uuid(),
  id: z.string().uuid().optional(),
  refundedItemId: z.string().uuid().optional(),
  reimbursementItemId: z.string().uuid().optional(),
  manuallySettled: z.boolean().optional(),
  note: z
    .string()
    .trim()
    .max(transactionItemNoteMaxLength)
    .nullable()
    .optional(),
  specialStatus: z
    .enum(transactionWritableSpecialStatuses)
    .nullable()
    .optional(),
});

// 修改时已有的派生状态（已报销 / 报销结余）须原样回传，服务端会拒绝任何改动。
const updateTransactionItemRequestSchema = transactionItemRequestSchema.extend({
  specialStatus: z.enum(transactionSpecialStatuses).nullable().optional(),
});

const normalTransactionRequestSchema = z.object({
  attachmentIds: z
    .array(z.string().uuid())
    .max(transactionAttachmentLimits.maxCount)
    .optional(),
  accountId: z.string().uuid(),
  items: z.array(transactionItemRequestSchema).min(1),
  ledgerId: z.string().uuid(),
  merchantId: z.string().uuid(),
  note: z.string().max(2000).nullable(),
  transactionAt: z.string().datetime({ offset: true }),
  type: z.enum(["expense", "income"]),
});

const transferTransactionRequestSchema = z.object({
  accountId: z.string().uuid(),
  ledgerId: z.string().uuid(),
  note: z.string().max(2000).nullable(),
  transactionAt: z.string().datetime({ offset: true }),
  transferAmount: z.number().positive().refine(hasValidMoneyPrecision, {
    message: transactionErrorCodes.amountInvalid,
  }),
  transferTargetAccountId: z.string().uuid(),
  transferFeeAmount: z
    .number()
    .positive()
    .refine(hasValidMoneyPrecision, {
      message: transactionErrorCodes.transferFeeAmountInvalid,
    })
    .nullable()
    .optional(),
  transferTargetAmount: z
    .number()
    .positive()
    .refine(hasValidMoneyPrecision, {
      message: transactionErrorCodes.amountInvalid,
    })
    .nullable()
    .optional(),
  type: z.literal("transfer"),
});

export const createTransactionRequestSchema = z
  .discriminatedUnion("type", [
    normalTransactionRequestSchema,
    transferTransactionRequestSchema,
  ])
  .superRefine((value, context) => {
    if (
      value.type === "transfer" &&
      value.transferTargetAccountId === value.accountId
    ) {
      addSameAccountTransferIssue(context);
    }
  });

export const updateTransactionRequestSchema = z
  .discriminatedUnion("type", [
    normalTransactionRequestSchema.extend({
      items: z.array(updateTransactionItemRequestSchema).min(1),
      expectedUpdatedAtByItemId: z
        .record(z.string().uuid(), z.string().datetime({ offset: true }))
        .optional()
        .default({}),
    }),
    transferTransactionRequestSchema,
  ])
  .superRefine((value, context) => {
    if (
      value.type === "transfer" &&
      value.transferTargetAccountId === value.accountId
    ) {
      addSameAccountTransferIssue(context);
    }
  });

export const transactionIdParamsSchema = z.object({
  transactionRecordId: z.string().uuid(),
});

export const transactionLedgerQuerySchema = z.object({
  ledgerId: z.string().uuid(),
});

export const okResponseSchema = z.object({ ok: z.literal(true) });

/** 外部程序重发同一次记账时带同一个 UUID，服务端只写入一次（#1402）。 */
export const createTransactionHeadersSchema = z.object({
  "idempotency-key": z.string().uuid().optional().openapi({
    description: "重发同一笔时带同一个 UUID，不会重复记账",
  }),
});

export const createdTransactionResponseSchema = z.object({
  ok: z.literal(true),
  transactionRecordId: z.string().uuid().nullable(),
});
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number().int(),
  }),
});

export const updateBalanceAdjustmentRequestSchema = z
  .object({
    transactionRecordId: z
      .string()
      .uuid({ error: () => balanceAdjustmentErrorMessages.invalid }),
    transactionAt: z.string().datetime({
      offset: true,
      error: () => balanceAdjustmentErrorMessages.dateInvalid,
    }),
    note: z
      .string()
      .trim()
      .max(2000, { error: () => balanceAdjustmentErrorMessages.noteTooLong })
      .nullable(),
  })
  .strict();
export type UpdateBalanceAdjustmentInput = z.infer<
  typeof updateBalanceAdjustmentRequestSchema
> & { ledgerId: string };
export function parseUpdateBalanceAdjustmentForm(formData: FormData) {
  const offset = parseTimeZoneOffsetMinutes(
    getFormText(formData, "timeZoneOffsetMinutes"),
  );
  const transactionAt =
    offset === null
      ? null
      : parseTransactionAt(getFormText(formData, "transactionAt"), offset);
  return updateBalanceAdjustmentRequestSchema.safeParse({
    transactionRecordId: getFormText(formData, "transactionRecordId"),
    transactionAt: transactionAt ?? "",
    note: getFormText(formData, "note").trim() || null,
  });
}

export const createBalanceAdjustmentSchema = z.object({
  ledgerId: z
    .string()
    .uuid({ error: () => balanceAdjustmentErrorMessages.invalid }),
  accountId: z
    .string()
    .uuid({ error: () => balanceAdjustmentErrorMessages.invalid }),
  signedDelta: z
    .number()
    .finite()
    .refine(
      (value) =>
        value !== 0 &&
        Math.abs(value) < 1e12 &&
        /^-?\d+(\.\d{1,2})?$/.test(String(value)),
      { error: () => balanceAdjustmentErrorMessages.amountInvalid },
    ),
  transactionAt: z.string().datetime({
    offset: true,
    error: () => balanceAdjustmentErrorMessages.dateInvalid,
  }),
  note: z
    .string()
    .max(2000, { error: () => balanceAdjustmentErrorMessages.noteTooLong })
    .nullable(),
});
export type CreateBalanceAdjustmentInput = z.infer<
  typeof createBalanceAdjustmentSchema
>;

export const merchantEntrySuggestionsQuerySchema =
  transactionLedgerQuerySchema.extend({
    merchantId: z.string().uuid(),
  });
export const merchantEntrySuggestionsSchema = z.object({
  recommendedAccountIds: z.array(z.string().uuid()),
  automaticCategoryIds: z.array(z.string().uuid()).openapi({
    description:
      "自动添加的明细分类，按顺序每个 id 添加一条；同一分类平时一笔记几条就重复几次",
  }),
  quickAmounts: z.array(
    z.object({
      categoryId: z.string().uuid(),
      currency: z.string(),
      lastAmount: z.string(),
      frequentAmounts: z.array(z.string()),
    }),
  ),
});
/**
 * #1420：拍照记账按识别出的商品名（明细备注）带出以前记过的分类；
 * 传商家时还在这个商家的明细里找相近商品名，并返回这个商家最常用的分类。
 */
export const itemNoteCategoriesInputSchema =
  transactionLedgerQuerySchema.extend({
    notes: z
      .array(z.string().trim().min(1).max(transactionItemNoteMaxLength))
      .max(itemNoteCategoriesMaxNotes),
    merchantId: z.string().uuid().optional(),
  });
const itemNoteCategorySchema = z.object({
  note: z.string(),
  categoryId: z.string().uuid(),
});
/** #1517：拍照记账 AI 识别。 */
export const receiptAiRecognitionInputSchema =
  transactionLedgerQuerySchema.extend({
    image: z
      .string()
      .min(1)
      .max(receiptAiLimits.maxImageBase64Length)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/)
      .openapi({ description: "照片（base64，不含 data: 前缀）" }),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    categories: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          name: z.string().trim().min(1).max(200),
        }),
      )
      .max(receiptAiLimits.maxCategories)
      .openapi({ description: "可选的支出分类（名称写「大分类›小分类」）" }),
  });
const receiptAiItemSchema = z.object({
  /** 小票上的商品名原文。 */
  name: z.string(),
  /** 中文备注（商品是什么）。 */
  note: z.string(),
  amount: z.number().int(),
  quantity: z.number().int().positive().nullable(),
  /** 从传入的分类里选的 id；没有合适的为 null。 */
  categoryId: z.string().nullable(),
});
export const receiptAiRecognitionSchema = z.object({
  storeName: z.string().nullable(),
  registrationNumber: z.string().nullable(),
  /** YYYY-MM-DD */
  date: z.string().nullable(),
  /** HH:MM */
  time: z.string().nullable(),
  total: z.number().int().nullable(),
  items: z.array(receiptAiItemSchema),
  /** 外税合计（税込小票为 0）。 */
  tax: z.number().int(),
  paymentMethod: z.enum(receiptPaymentMethods).nullable(),
  /** 卡号末尾 4 位（#1583，按它选付款账户）；没印为 null。 */
  cardLastDigits: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
});
export type ReceiptAiRecognition = z.infer<typeof receiptAiRecognitionSchema>;

export const itemNoteCategoriesSchema = z.object({
  categories: z.array(itemNoteCategorySchema),
  /** 这个商家最常用的分类（没传商家或商家没有记录时为 null）。 */
  merchantCategoryId: z.string().uuid().nullable(),
});
export type ItemNoteCategory = z.infer<typeof itemNoteCategorySchema>;
export type ItemNoteCategories = z.infer<typeof itemNoteCategoriesSchema>;
export const frequentMerchantsSchema = z.array(
  z.object({
    merchantId: z.string().uuid(),
    recordCount: z.number().int().nonnegative(),
  }),
);
export type MerchantEntrySuggestions = z.infer<
  typeof merchantEntrySuggestionsSchema
>;

/** #1542 再记一笔：参考范围（近 1 个月 / 近 3 个月 / 近 1 年）。 */
export const merchantRepeatPeriods = ["1m", "3m", "1y"] as const;
export type MerchantRepeatPeriod = (typeof merchantRepeatPeriods)[number];
export const defaultMerchantRepeatPeriod: MerchantRepeatPeriod = "3m";
/** 网址里的参考范围；不认识的值按默认（近 3 个月）。 */
export function resolveMerchantRepeatPeriod(
  value: string | undefined,
): MerchantRepeatPeriod {
  return (
    merchantRepeatPeriods.find((period) => period === value) ??
    defaultMerchantRepeatPeriod
  );
}
export const merchantRepeatPatternsQuerySchema =
  merchantEntrySuggestionsQuerySchema.extend({
    period: z
      .enum(merchantRepeatPeriods)
      .default(defaultMerchantRepeatPeriod)
      .openapi({
        description: "参考范围：1m 近 1 个月、3m 近 3 个月、1y 近 1 年",
      }),
  });
const merchantRepeatItemSchema = z.object({
  categoryId: z.string().uuid(),
  categoryName: z.string(),
  categoryIconName: z.string(),
  parentCategoryName: z.string().nullable(),
  note: z.string().nullable(),
});
export const merchantRepeatPatternSchema = z.object({
  /** 订单种类：明细的分类 + 备注组合。 */
  key: z.string(),
  count: z.number().int().positive(),
  /** 这种订单最近一笔，用来「复制」打开记一笔。 */
  latestRecordId: z.string().uuid(),
  latestTransactionAt: z.string(),
  amount: z.string(),
  currency: z.string(),
  items: z.array(merchantRepeatItemSchema),
});
export const merchantRepeatPatternsSchema = z.object({
  period: z.enum(merchantRepeatPeriods),
  patterns: z.array(merchantRepeatPatternSchema),
});
export type MerchantRepeatItem = z.infer<typeof merchantRepeatItemSchema>;
export type MerchantRepeatPattern = z.infer<typeof merchantRepeatPatternSchema>;
export type MerchantRepeatPatterns = z.infer<
  typeof merchantRepeatPatternsSchema
>;
export type FrequentMerchant = z.infer<typeof frequentMerchantsSchema>[number];

export const transactionLinkCandidatePageInputSchema = z.object({
  offset: z.number().int().nonnegative().optional(),
  settled: z.boolean().optional(),
  query: z.string().optional(),
  month: z
    .string()
    .regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
    .nullable()
    .optional(),
  merchantId: z.uuid().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional(),
});
export type TransactionLinkCandidatePageInput = z.input<
  typeof transactionLinkCandidatePageInputSchema
>;

export const transactionOffsetEntryQuerySchema = z.object({
  ledgerId: z.uuid(),
  recordId: z.uuid(),
  kind: z.enum(["refund", "reimbursement"]),
});

/** #1120：照片上传与签名读取 API 的输入校验。 */
export const attachmentUploadRequestSchema = z.object({
  ledgerId: z.string().uuid(),
  byteSize: z.number().int().min(1).max(transactionAttachmentLimits.maxBytes),
  width: z.number().int().min(1).max(20000),
  height: z.number().int().min(1).max(20000),
});

export const attachmentIdParamsSchema = z.object({
  attachmentId: z.string().uuid(),
});

/**
 * 未提供照片字段：不改动编辑记录已有的附件；
 * 提供 attachmentIdsPresent 隐藏字段：空数组表示全部移除。
 */
export function parseTransactionAttachmentIds(
  formData: FormData,
): { ok: true; value: string[] | undefined } | { ok: false } {
  if (!formData.has("attachmentIdsPresent") && !formData.has("attachmentIds")) {
    return { ok: true, value: undefined };
  }
  const parsed = z
    .array(z.string().uuid())
    .max(transactionAttachmentLimits.maxCount)
    .safeParse(
      formData
        .getAll("attachmentIds")
        .map((value) => (typeof value === "string" ? value : null)),
    );
  if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) {
    return { ok: false };
  }
  return { ok: true, value: parsed.data };
}

/** 批量删除明细（#1327）：要删除的记录 id，去掉重复。 */
export function parseTransactionBatchVoidInput(
  input: unknown,
): ValidationResult<
  { transactionRecordIds: string[] },
  VoidTransactionValidationErrorCode
> {
  const ids = parseBatchIds(input, transactionErrorCodes.voidInvalid);
  return ids.ok ? valid({ transactionRecordIds: ids.value }) : ids;
}

// ---- 明细查询 API（#1341 后续）：与明细页同一套分组、筛选与搜索 ----

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .openapi({ example: "2026-12-01" });
const pageOffsetSchema = z.coerce.number().int().min(0).default(0);

/** 筛选条件：与明细页「筛选」一致；specialStatuses 用逗号分隔多个值。 */
export const transactionFilterQuerySchema = z.object({
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  dateFrom: isoDateSchema.optional(),
  dateTo: isoDateSchema.optional(),
  holderId: z
    .union([z.string().uuid(), z.literal(unassignedAccountHolderId)])
    .optional(),
  memberId: z.string().uuid().optional(),
  merchantId: z.string().uuid().optional(),
  parentCategoryId: z.string().uuid().optional(),
  recordType: z.enum(transactionFilterRecordTypes).default("all"),
  specialStatuses: z
    .string()
    .optional()
    .transform((value) => (value ? value.split(",") : undefined))
    .pipe(z.array(z.enum(transactionSpecialStatuses)).optional())
    .openapi({ type: "string", example: "pendingReimbursement" }),
});

export const transactionGroupListQuerySchema =
  transactionFilterQuerySchema.extend({
    groupBy: z.enum(transactionGroupByValues).default("month"),
    ledgerId: z.string().uuid(),
    offset: pageOffsetSchema,
  });

export const transactionGroupKeyParamsSchema = z.object({
  groupKey: z.string().min(1).max(100),
});

export const transactionSearchQuerySchema = z.object({
  ledgerId: z.string().uuid(),
  offset: pageOffsetSchema,
  q: z.string().trim().min(1).max(100),
});

export const transactionSearchMonthParamsSchema = z.object({
  monthKey: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .openapi({ example: "2026-12" }),
});

const spendingSubjectQueryFields = {
  ledgerId: z.string().uuid(),
  subjectId: z.string().uuid().describe("商家 / 大分类 / 小分类 / 账户的 ID。"),
  subjectType: z
    .enum(spendingSubjectKinds)
    .describe(
      "merchant = 商家，parentCategory = 大分类，category = 小分类，account = 账户。",
    ),
};

export const spendingRankingQuerySchema = z.object(spendingSubjectQueryFields);

export const spendingSummaryQuerySchema = z.object({
  ...spendingSubjectQueryFields,
  year: z.coerce
    .number()
    .int()
    .min(1900)
    .max(9999)
    .optional()
    .openapi({ example: 2026 }),
});

export const transactionBatchVoidRequestSchema = z.object({
  ledgerId: z.string().uuid(),
  transactionRecordIds: batchIdsSchema,
});

const amountSummarySchema = z.looseObject({
  balance: z.string(),
  currency: z.string(),
  expense: z.string(),
  income: z.string(),
  missingRateCount: z.number().int().optional(),
});

const transactionGroupSummarySchema = z.looseObject({
  id: z.string(),
  key: z.string(),
  label: z.string(),
  summary: amountSummarySchema,
  transactionCount: z.number().int(),
});

const transactionListItemSchema = z.looseObject({
  account_currency: z.string(),
  account_name: z.string(),
  amount: z.string(),
  categoryItems: z.array(
    z.looseObject({
      amount: z.string(),
      categoryName: z.string(),
      parentCategoryName: z.string().nullable(),
    }),
  ),
  id: z.string().uuid(),
  merchant_name: z.string().nullable(),
  note: z.string().nullable(),
  transaction_at: z.string(),
  type: z.string(),
});

export const transactionGroupPageResponseSchema = z.object({
  groupBy: z.enum(transactionGroupByValues),
  groups: z.array(transactionGroupSummarySchema),
  nextOffset: z.number().int().nullable(),
});

export const transactionItemPageResponseSchema = z.object({
  groups: z.array(
    z.object({
      date: z.string(),
      items: z.array(transactionListItemSchema),
      label: z.string(),
      summary: amountSummarySchema,
    }),
  ),
  nextOffset: z.number().int().nullable(),
});

const spendingRankingEntrySchema = z.object({
  expense: z.string(),
  id: z.string(),
  income: z.string(),
  name: z.string(),
  transactionCount: z.number().int(),
});

export const spendingRankingResponseSchema = z.object({
  categories: z
    .array(spendingRankingEntrySchema)
    .describe("按小分类的累计收支。"),
  currency: z.string(),
  merchants: z.array(spendingRankingEntrySchema).describe("按商家的累计收支。"),
});

export const spendingSummaryResponseSchema = z.object({
  currency: z.string(),
  expense: z.string(),
  firstMonthKey: z
    .string()
    .nullable()
    .describe("第一笔记录所在的月份（YYYY-MM），没有记录时为 null。"),
  income: z.string(),
  latestTransactionAt: z.string().nullable(),
  missingRateCount: z.number().int(),
  monthSpan: z
    .number()
    .int()
    .describe("从第一笔所在月到本月的月数（算月均用），没有记录时为 0。"),
  months: z
    .array(
      z.object({
        expense: z.string(),
        income: z.string(),
        key: z.string(),
        transactionCount: z.number().int(),
      }),
    )
    .describe("year 这一年 1～12 月的收支。"),
  transactionCount: z.number().int(),
  year: z.number().int(),
  years: z.array(z.number().int()).describe("有记录的年份，从新到旧。"),
});

export const transactionDetailResponseSchema = z.object({
  canDelete: z.boolean(),
  editRestriction: z
    .enum(["archivedAccount", "linked", "permission"])
    .nullable(),
  initialValues: z.looseObject({}),
  recordMeta: z
    .object({
      createdAt: z.string(),
      createdByName: z.string().nullable(),
      createdViaApiToken: z.boolean(),
      importSource: z.enum(["excel", "suishouji"]).nullable(),
      updated: z
        .object({
          at: z.string(),
          byName: z.string().nullable(),
          viaApiToken: z.boolean(),
        })
        .nullable(),
    })
    .describe(
      "记录人与记账时间、最后修改人与修改时间；单人账本名字为 null，没改过时 updated 为 null；viaApiToken 表示经 API 令牌（AI）记下或修改。",
    ),
});

export const transactionBatchVoidResponseSchema = z.object({
  deletedCount: z.number().int(),
  removedIds: z
    .array(z.string().uuid())
    .describe("这次删掉的与之前已经被删除的记录 id（不含没删的）。"),
  skipped: z.object({
    accountArchived: z.number().int(),
    forbidden: z.number().int(),
    linked: z.number().int(),
    notFound: z.number().int(),
  }),
});
