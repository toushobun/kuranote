import "server-only";

import { getRecurringService } from "internal/recurring/adapter/next/recurringServiceContext";
import { recurringOccurrenceFields } from "internal/recurring/util/recurringOccurrenceFields";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { isUuid } from "utils/formData";

/**
 * 记一笔保存成功后：从「待记账」打开的（表单带定期记账与到期日），记下这次已处理。
 * 记录已经保存成功，这里失败只记日志，不影响保存结果（待记账里还会显示，可再跳过）。
 */
export async function markRecurringOccurrenceFromForm(
  formData: FormData,
  transactionRecordId: string | null,
  dependencies?: RequestDependencies,
) {
  const id = formData.get(recurringOccurrenceFields.entryId);
  const dueDate = formData.get(recurringOccurrenceFields.dueDate);
  if (
    typeof id !== "string" ||
    typeof dueDate !== "string" ||
    !isUuid(id) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
  ) {
    return;
  }
  try {
    const { service } = await getRecurringService(dependencies);
    await service.markRecorded(id, dueDate, transactionRecordId);
  } catch (error) {
    console.error("[recurring] mark recorded failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
  }
}
