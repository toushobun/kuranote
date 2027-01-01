import type { RecurringAutoRepository } from "internal/recurring/repository/recurringEntryRepository";
import type { RecurringRestDayCheck } from "internal/recurring/service/recurringEntryService";
import {
  addDays,
  listDueDates,
} from "internal/recurring/util/recurringSchedule";
import {
  dueDateTransactionAt,
  timeIn,
  todayIn,
} from "internal/recurring/util/recurringClock";
import { toRecurringRpcPayload } from "internal/recurring/util/recurringRpcPayload";
import type { Logger } from "internal/shared/logging/logger";

export type RecurringAutoRunSummary = { created: number; failed: number };

/**
 * 「自动记下」：到了设定时刻（当地时间）还没处理的到期日逐个写入记录，记账时间为到期日的该时刻。
 * 打开 App 时按当前账本执行，每日 Cron 补上没人打开的账本。
 * 单个失败（创建人已离开账本、账户已删除等）只记日志，留在待记账里由用户处理。
 */
export async function runRecurringAutoEntries({
  isRestDay,
  ledgerId,
  logger,
  now = new Date(),
  repository,
}: {
  isRestDay: RecurringRestDayCheck;
  ledgerId?: string;
  logger: Logger;
  now?: Date;
  repository: RecurringAutoRepository;
}): Promise<RecurringAutoRunSummary> {
  const entries = await repository.listAutoEntries(ledgerId);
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
    // 今天的要等到设定时刻。
    const today = todayIn(country, now);
    const lastDue =
      timeIn(country, now) >= entry.autoTime ? today : addDays(today, -1);
    if (lastDue < entry.generateFrom) continue;
    const dueDates = listDueDates(
      entry.schedule,
      (date) => isRestDay(country, date),
      entry.generateFrom,
      lastDue,
    ).filter((date) => !handled.has(`${entry.id}:${date}`));
    const payload = toRecurringRpcPayload(entry.template);
    if (payload === null) {
      // 内容没填完整的留在待记账里（保存时已挡住，这里只是保险）。
      if (dueDates.length > 0) {
        summary.failed += dueDates.length;
        logger.error("[recurring] auto entry incomplete", {
          recurringEntryId: entry.id,
        });
      }
      continue;
    }
    for (const dueDate of dueDates) {
      try {
        const recordId = await repository.createTransaction({
          dueDate,
          payload,
          recurringEntryId: entry.id,
          transactionAt: dueDateTransactionAt(country, dueDate, entry.autoTime),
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
