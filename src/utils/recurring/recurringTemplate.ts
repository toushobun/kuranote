import {
  recurringErrorMessages,
  type RecurringTemplate,
} from "internal/recurring";
import { previewQueuedTransactionSave } from "internal/transaction/adapter/next/queuedTransactionOperation";
import {
  buildTransactionRetryDraft,
  type TransactionRetryDraft,
} from "utils/transactionSaveQueue/retryDraft";

type TemplateResult =
  | { ok: true; template: RecurringTemplate }
  | { ok: false; error: string };

/** 待输入（空着）的明细分类、金额在校验时先用的占位值，校验后还原成 null。 */
const placeholderCategoryId = "00000000-0000-4000-8000-000000000000";
const placeholderAmount = "1";

function isBlank(value: FormDataEntryValue) {
  return typeof value === "string" && value.trim() === "";
}

function isZeroAmount(value: FormDataEntryValue) {
  return typeof value === "string" && !isBlank(value) && Number(value) === 0;
}

/**
 * 记一笔小票保存的内容转为定期记账的「记什么」（不含日期、照片、退款报销关联）。
 * 可以先不填完整：明细的分类、金额空着为 null（待输入），转账金额空着或 0 记为 0，
 * 校验时先用占位值通过。要不要填完整由「到期时」决定（自动记下必须填好）。
 */
export function templateFromForm(formData: FormData): TemplateResult {
  const blankCategories = new Set<number>();
  const blankAmounts = new Set<number>();
  let categoryIndex = 0;
  let amountIndex = 0;
  let zeroTransfer = false;
  let zeroTarget = false;
  const checked = new FormData();
  for (const [key, value] of formData.entries()) {
    let next = value;
    if (key === "itemCategoryId") {
      if (isBlank(value)) {
        blankCategories.add(categoryIndex);
        next = placeholderCategoryId;
      }
      categoryIndex += 1;
    } else if (key === "itemAmount") {
      if (isBlank(value)) {
        blankAmounts.add(amountIndex);
        next = placeholderAmount;
      }
      amountIndex += 1;
    } else if (
      key === "transferAmount" &&
      (isBlank(value) || isZeroAmount(value))
    ) {
      zeroTransfer = true;
      next = placeholderAmount;
    } else if (key === "transferTargetAmount" && isZeroAmount(value)) {
      zeroTarget = true;
      next = placeholderAmount;
    }
    checked.append(key, next);
  }
  const preview = previewQueuedTransactionSave("create", checked);
  if (!preview.ok) return { error: preview.error, ok: false };
  const values = preview.values;
  if (!values) return { error: recurringErrorMessages.inputInvalid, ok: false };
  if (values.type === "transfer") {
    return {
      ok: true,
      template: {
        accountId: values.accountId,
        note: values.note,
        transferAmount: zeroTransfer ? 0 : values.transferAmount,
        transferFeeAmount: values.transferFeeAmount,
        transferTargetAccountId: values.transferTargetAccountId,
        transferTargetAmount: zeroTarget ? 0 : values.transferTargetAmount,
        type: "transfer",
      },
    };
  }
  return {
    ok: true,
    template: {
      items: values.items.map((item, index) => ({
        amount: blankAmounts.has(index) ? null : item.amount,
        categoryId: blankCategories.has(index) ? null : item.categoryId,
        specialStatus:
          item.specialStatus === "pendingReimbursement"
            ? "pendingReimbursement"
            : null,
      })),
      merchantId: values.merchantId,
      note: values.note,
      payments: values.payments,
      type: values.type,
    },
  };
}

const emptyIfZero = (amount: string) => (Number(amount) === 0 ? "" : amount);

/**
 * 定期记账的内容带回记一笔小票（记账时间由调用方给定）。
 * 记账时（zeroAsEmpty）金额 0 留空成「待输入」，这次再填。
 */
export function templateToDraft(
  template: RecurringTemplate,
  transactionAt: string,
  { zeroAsEmpty = false }: { zeroAsEmpty?: boolean } = {},
): TransactionRetryDraft {
  const draft = buildTransactionRetryDraft(
    template.type === "transfer"
      ? { ...template, transactionAt }
      : {
          ...template,
          // 待输入的明细先放 0 / 空分类，下面再把金额清空。
          items: template.items.map((item) => ({
            ...item,
            amount: item.amount ?? 0,
            categoryId: item.categoryId ?? "",
          })),
          transactionAt,
        },
  );
  if (draft.kind === "normal" && template.type !== "transfer") {
    draft.values.items = draft.values.items?.map((item, index) =>
      template.items[index]?.amount === null ? { ...item, amount: "" } : item,
    );
  }
  if (!zeroAsEmpty) return draft;
  if (draft.kind === "transfer") {
    const values = draft.values;
    return {
      kind: "transfer",
      values: {
        ...values,
        transferAmount: emptyIfZero(values.transferAmount),
        transferTargetAmount: emptyIfZero(values.transferTargetAmount ?? ""),
      },
    };
  }
  return {
    kind: "normal",
    values: {
      ...draft.values,
      items: draft.values.items?.map((item) => ({
        ...item,
        amount: emptyIfZero(item.amount),
      })),
    },
  };
}

/** 金额合计。 */
export function templateAmount(template: RecurringTemplate) {
  if (template.type === "transfer") return template.transferAmount;
  return template.items.reduce((total, item) => total + (item.amount ?? 0), 0);
}
