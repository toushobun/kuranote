import type { RecurringAutoRepository } from "internal/recurring/repository/recurringEntryRepository";
import type { RecurringRestDayCheck } from "internal/recurring/service/recurringEntryService";
import {
  dueDateTransactionAt,
  todayIn,
} from "internal/recurring/util/recurringClock";
import { toRecurringRpcPayload } from "internal/recurring/util/recurringRpcPayload";
import { listDueDates } from "internal/recurring/util/recurringSchedule";
import type { Logger } from "internal/shared/logging/logger";

export type RecurringAutoRunSummary = { created: number; failed: number };

/**
 * 每日 Cron：「自动记下」的规则，把到今天为止还没处理的到期日逐个写入记录。
 * 单个失败（创建人已离开账本、账户已删除等）只记日志，留在待记账里由用户处理。
 */
export async function runRecurringAutoEntries({
  isRestDay,
  logger,
  now = new Date(),
  repository,
}: {
  isRestDay: RecurringRestDayCheck;
  logger: Logger;
  now?: Date;
  repository: RecurringAutoRepository;
}): Promise<RecurringAutoRunSummary> {
  const entries = await repository.listAutoEntries();
  const from = entries.reduce<string | null>(
    (min, entry) =>
      min === null || entry.generateFrom < min ? entry.generateFrom : min,
    null,
  );
  if (from === null) return { created: 0, failed: 0 };
  const handled = new Set(
    (
      await repository.listOccurrences(
        entries.map((entry) => entry.id),
        from,
      )
    ).map((item) => `${item.recurringEntryId}:${item.dueDate}`),
  );

  const summary: RecurringAutoRunSummary = { created: 0, failed: 0 };
  for (const entry of entries) {
    const country = entry.schedule.holidayCountry;
    const today = todayIn(country, now);
    if (today < entry.generateFrom) continue;
    const dueDates = listDueDates(
      entry.schedule,
      (date) => isRestDay(country, date),
      entry.generateFrom,
      today,
    ).filter((date) => !handled.has(`${entry.id}:${date}`));
    for (const dueDate of dueDates) {
      try {
        const recordId = await repository.createTransaction({
          dueDate,
          payload: toRecurringRpcPayload(entry.template),
          recurringEntryId: entry.id,
          transactionAt: dueDateTransactionAt(country, dueDate),
        });
        if (recordId) summary.created += 1;
      } catch {
        summary.failed += 1;
        logger.error("[recurring] auto entry failed", {
          dueDate,
          recurringEntryId: entry.id,
        });
      }
    }
  }
  return summary;
}
