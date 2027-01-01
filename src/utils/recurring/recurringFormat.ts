import { translate } from "i18n/translate";
import {
  recurringMonthEndDay,
  type RecurringSchedule,
} from "internal/recurring";
import { weekdayLabel } from "utils/weekday";

function weekdayOf(isoDate: string) {
  return weekdayLabel(new Date(`${isoDate}T00:00:00Z`).getUTCDay());
}

/** 「12/28（周一）」 */
export function formatDueDateShort(isoDate: string) {
  const [, month, day] = isoDate.split("-").map(Number);
  return `${month}/${day}（${weekdayOf(isoDate)}）`;
}

/** 「12月28日（周一）」，不是今年时带年份。 */
export function formatDueDateLong(isoDate: string, currentYear: number) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const prefix =
    year === currentYear
      ? ""
      : translate("dateTime.year", { year: String(year) });
  return translate("format.recurringFormat.dueDateLong", {
    prefix,
    month: String(month),
    day: String(day),
    weekday: weekdayOf(isoDate),
  });
}

function dayLabel(day: number | null) {
  return day === null || day === recurringMonthEndDay
    ? translate("recurring.monthEnd")
    : translate("format.recurringFormat.dayOfMonth", { day: String(day) });
}

/** 编辑页「日期」一行：不含重复频率。 */
export function formatScheduleDate(schedule: RecurringSchedule) {
  if (schedule.frequency === "monthly") {
    if (schedule.dayRule === "first_workday")
      return translate("recurring.firstWorkday");
    if (schedule.dayRule === "last_workday")
      return translate("recurring.lastWorkday");
  }
  const date =
    schedule.frequency === "weekly"
      ? weekdayLabel(schedule.weekday ?? 1)
      : schedule.frequency === "yearly"
        ? translate("format.recurringFormat.monthAndDay", {
            day: dayLabel(schedule.dayOfMonth),
            month: String(schedule.month ?? 1),
          })
        : dayLabel(schedule.dayOfMonth);
  return schedule.holidayShift === "none"
    ? date
    : `${date} · ${translate("recurring.holidayShiftLabel")}${translate(`recurring.holidayShifts.${schedule.holidayShift}`)}`;
}

/** 列表上的规则说明：「每月 27 日 · 遇休息日顺延」「每月最后一个工作日」「每周一」。 */
export function formatSchedule(schedule: RecurringSchedule) {
  const frequency = translate(`recurring.frequencies.${schedule.frequency}`);
  if (schedule.frequency === "weekly") {
    // 「每周 周一」读起来别扭，写成「每周一」。
    return `${frequency}${formatScheduleDate(schedule).slice(1)}`;
  }
  const date = formatScheduleDate(schedule);
  // 数字前留空格（「每月 27 日」），文字直接接上（「每月月末」「每月最后一个工作日」）。
  return /^\d/.test(date) ? `${frequency} ${date}` : `${frequency}${date}`;
}

/** 开始 / 结束月份：「2026年12月」。 */
export function formatYearMonth(isoDate: string) {
  const [year, month] = isoDate.split("-").map(Number);
  return translate("recurring.yearMonth", {
    year: String(year),
    month: String(month),
  });
}
