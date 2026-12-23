import "server-only";

import { notFound } from "next/navigation";

import { canWriteTransaction } from "internal/ledger";
import { getRecurringService } from "internal/recurring/adapter/next/recurringServiceContext";
import { todayIn } from "internal/recurring/util/recurringClock";
import { isUuid } from "utils/formData";
import { defaultHolidayCountry } from "utils/recurring/recurringScheduleDraft";

/** 定期记账列表页。 */
export async function loadRecurringEntries() {
  const { currentLedger, service } = await getRecurringService();
  return {
    canWrite: canWriteTransaction(currentLedger.currentUserRole),
    entries: await service.listViews(),
  };
}

/** 编辑页：找不到或无权修改时显示 404。 */
export async function loadRecurringEntry(id: string) {
  if (!isUuid(id)) notFound();
  const { service } = await getRecurringService();
  const entry = await service.getView(id);
  if (!entry || !entry.canEdit) notFound();
  return entry;
}

/** 记一笔带入「待记账」：规则存在且该日期确实待记账时才带入。 */
export async function loadRecurringPendingEntry(
  id: string | undefined,
  dueDate: string | undefined,
) {
  if (!id || !dueDate || !isUuid(id)) return null;
  const { service } = await getRecurringService();
  const entry = await service.getView(id);
  if (!entry || !entry.pendingDates.includes(dueDate)) return null;
  return { dueDate, entry };
}

/** 新增页：无记账权限时 404；默认节假日国家按账本本位币，「今天」按该国。 */
export async function loadRecurringEditorDefaults() {
  const { currentLedger } = await getRecurringService();
  if (!canWriteTransaction(currentLedger.currentUserRole)) notFound();
  const holidayCountry = defaultHolidayCountry(currentLedger.baseCurrency);
  return { holidayCountry, today: todayIn(holidayCountry) };
}
