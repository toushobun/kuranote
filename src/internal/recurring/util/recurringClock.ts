import type { RecurringHolidayCountry } from "internal/recurring/entity/recurringSchedule";

/** 节假日国家对应的时区：「今天」与记账时间都按当地算。 */
const timeZones: Record<RecurringHolidayCountry, string> = {
  cn: "Asia/Shanghai",
  jp: "Asia/Tokyo",
};
const utcOffsets: Record<RecurringHolidayCountry, string> = {
  cn: "+08:00",
  jp: "+09:00",
};

/** 当地今天的日期（YYYY-MM-DD）。 */
export function todayIn(country: RecurringHolidayCountry, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: timeZones[country],
    year: "numeric",
  }).format(now);
}

/** 到期日当地 0 点，作为自动记下的记账时间。 */
export function dueDateTransactionAt(
  country: RecurringHolidayCountry,
  dueDate: string,
) {
  return `${dueDate}T00:00:00${utcOffsets[country]}`;
}
