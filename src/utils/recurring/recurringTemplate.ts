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

/** 记一笔小票保存的内容转为定期记账的「记什么」（不含日期、照片、退款报销关联）。 */
export function templateFromForm(formData: FormData): TemplateResult {
  const preview = previewQueuedTransactionSave("create", formData);
  if (!preview.ok) return { error: preview.error, ok: false };
  const values = preview.values;
  if (!values) return { error: recurringErrorMessages.inputInvalid, ok: false };
  if (values.type === "transfer") {
    return {
      ok: true,
      template: {
        accountId: values.accountId,
        note: values.note,
        transferAmount: values.transferAmount,
        transferFeeAmount: values.transferFeeAmount,
        transferTargetAccountId: values.transferTargetAccountId,
        transferTargetAmount: values.transferTargetAmount,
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

/** 定期记账的内容带回记一笔小票（记账时间由调用方给定）。 */
export function templateToDraft(
  template: RecurringTemplate,
  transactionAt: string,
): TransactionRetryDraft {
  return buildTransactionRetryDraft({ ...template, transactionAt });
}

/** 金额合计。 */
export function templateAmount(template: RecurringTemplate) {
  if (template.type === "transfer") return template.transferAmount;
  return template.items.reduce((total, item) => total + item.amount, 0);
}
