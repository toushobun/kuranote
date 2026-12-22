import { z } from "zod";

import {
  transactionResultValues,
  transactionsMonthHref,
  transactionsResultHref,
  type TransactionResultValue,
} from "config/paths";
import { validateLinkedEditTransactionForm } from "internal/transaction/adapter/next/linkedEditInput";
import {
  transactionActionErrorMessages,
  transactionValidationErrorMessages,
  updateTransactionValidationErrorMessages,
  voidTransactionValidationErrorMessages,
} from "internal/transaction/errors";
import {
  parseUpdateBalanceAdjustmentForm,
  validateTransactionForm,
  validateUpdateTransferTransactionForm,
  validateVoidTransactionForm,
  type CreateTransactionFormValues,
} from "internal/transaction/schema";

/** 记账后台上传（#1270）支持的保存操作，对应现有的 4 个记账 Server Action。 */
export const queuedTransactionOperations = [
  "create",
  "saveEdit",
  "void",
  "updateBalanceAdjustment",
] as const;

export type QueuedTransactionOperation =
  (typeof queuedTransactionOperations)[number];

const maxQueuedFieldCount = 1000;
const maxQueuedFieldLength = 4000;

/** 客户端队列提交给服务端的一次保存：请求 ID、所属账本、操作与表单字段。 */
export const queuedTransactionSubmissionSchema = z.object({
  fields: z
    .array(
      z.tuple([
        z.string().min(1).max(200),
        z.string().max(maxQueuedFieldLength),
      ]),
    )
    .max(maxQueuedFieldCount),
  ledgerId: z.string().uuid(),
  operation: z.enum(queuedTransactionOperations),
  requestId: z.string().uuid(),
});

export type QueuedTransactionSubmission = z.infer<
  typeof queuedTransactionSubmissionSchema
>;

/**
 * applied：已写入（含重发前已写入过）；rejected：服务器拒绝，需要用户处理；
 * retry：数据库等临时问题，稍后自动重试。网络中断由客户端直接捕获。
 */
export type QueuedTransactionResult =
  | { status: "applied"; transactionRecordId: string | null }
  | { status: "rejected"; error: string }
  | { status: "retry"; error: string };

/** 编辑页保存按原类型与目标类型决定更新普通记录还是转账；不能互转时返回 null。 */
export function resolveEditSaveTarget(
  formData: FormData,
): "normal" | "transfer" | null {
  const sourceType = String(formData.get("sourceType") ?? "").trim();
  const targetType = String(
    formData.get("targetType") ?? formData.get("type") ?? "",
  ).trim();
  const validTypes = new Set(["expense", "income", "transfer"]);
  if (!validTypes.has(sourceType) || !validTypes.has(targetType)) return null;
  if (sourceType === targetType) {
    return targetType === "transfer" ? "transfer" : "normal";
  }
  return sourceType !== "transfer" && targetType !== "transfer"
    ? "normal"
    : null;
}

/** 放进队列前在浏览器端预先校验：通过时给出保存后跳转的页面与列表预览用的值。 */
export type QueuedTransactionPreview =
  | {
      ok: true;
      href: string;
      targetRecordId: string | null;
      values: CreateTransactionFormValues | null;
    }
  | { ok: false; error: string };

function monthHref(transactionAt: string, result: TransactionResultValue) {
  return transactionsMonthHref(transactionAt.slice(0, 7), result);
}

export function previewQueuedTransactionSave(
  operation: QueuedTransactionOperation,
  formData: FormData,
): QueuedTransactionPreview {
  switch (operation) {
    case "create": {
      const validation = validateTransactionForm(formData);
      if (!validation.ok) {
        return {
          error: transactionValidationErrorMessages[validation.error],
          ok: false,
        };
      }
      return {
        href: monthHref(
          validation.value.transactionAt,
          transactionResultValues.created,
        ),
        ok: true,
        targetRecordId: null,
        values: validation.value,
      };
    }
    case "saveEdit": {
      const target = resolveEditSaveTarget(formData);
      if (!target) {
        return { error: transactionActionErrorMessages.typeInvalid, ok: false };
      }
      const validation =
        target === "transfer"
          ? validateUpdateTransferTransactionForm(formData)
          : validateLinkedEditTransactionForm(formData);
      if (!validation.ok) {
        return {
          error: updateTransactionValidationErrorMessages[validation.error],
          ok: false,
        };
      }
      return {
        href: monthHref(
          validation.value.transactionAt,
          transactionResultValues.updated,
        ),
        ok: true,
        targetRecordId: validation.value.transactionRecordId,
        values: validation.value,
      };
    }
    case "void": {
      const validation = validateVoidTransactionForm(formData);
      if (!validation.ok) {
        return {
          error: voidTransactionValidationErrorMessages[validation.error],
          ok: false,
        };
      }
      return {
        href: transactionsResultHref(transactionResultValues.deleted),
        ok: true,
        targetRecordId: validation.value.transactionRecordId,
        values: null,
      };
    }
    case "updateBalanceAdjustment": {
      const parsed = parseUpdateBalanceAdjustmentForm(formData);
      if (!parsed.success) {
        return { error: parsed.error.issues[0].message, ok: false };
      }
      return {
        href: monthHref(
          parsed.data.transactionAt,
          transactionResultValues.updated,
        ),
        ok: true,
        targetRecordId: parsed.data.transactionRecordId,
        values: null,
      };
    }
  }
}
