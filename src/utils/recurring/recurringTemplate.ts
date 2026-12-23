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

const zeroTransferFields = ["transferAmount", "transferTargetAmount"] as const;

function isZeroAmount(value: FormDataEntryValue | null) {
  return (
    typeof value === "string" && value.trim() !== "" && Number(value) === 0
  );
}

/**
 * 记一笔小票保存的内容转为定期记账的「记什么」（不含日期、照片、退款报销关联）。
 * 定期记账允许转账金额为 0（每次记账时再填），校验时先用占位金额通过。
 */
export function templateFromForm(formData: FormData): TemplateResult {
  const zeroFields = new Set<string>();
  const checked = new FormData();
  for (const [key, value] of formData.entries()) {
    const zero =
      (zeroTransferFields as readonly string[]).includes(key) &&
      isZeroAmount(value);
    if (zero) zeroFields.add(key);
    checked.append(key, zero ? "1" : value);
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
        transferAmount: zeroFields.has("transferAmount")
          ? 0
          : values.transferAmount,
        transferFeeAmount: values.transferFeeAmount,
        transferTargetAccountId: values.transferTargetAccountId,
        transferTargetAmount: zeroFields.has("transferTargetAmount")
          ? 0
          : values.transferTargetAmount,
        type: "transfer",
      },
    };
  }
  return {
    ok: true,
    template: {
      items: values.items.map((item) => ({
        amount: item.amount,
        categoryId: item.categoryId,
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
  const draft = buildTransactionRetryDraft({ ...template, transactionAt });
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
  return template.items.reduce((total, item) => total + item.amount, 0);
}
