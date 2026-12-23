import {
  recurringMonthEndDay,
  type RecurringSchedule,
} from "internal/recurring/entity/recurringSchedule";

/** 判断某天是否休息日；由调用方按节假日国家传入（数据只在服务端）。 */
export type RestDayPredicate = (isoDate: string) => boolean;

const dayMs = 86_400_000;
// 休息日顺延 / 提前最多找这么多天（中国最长连休 8 天 + 周末，留足余量）。
const maxShiftDays = 31;
// 往后找到期日最多看的周期数（每周规则约 20 年）。
const maxPeriods = 1000;

export function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseIsoDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`);
}

export function addDays(isoDate: string, days: number) {
  return toIsoDate(new Date(parseIsoDate(isoDate).getTime() + days * dayMs));
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isoOf(year: number, month: number, day: number) {
  return toIsoDate(new Date(Date.UTC(year, month - 1, day)));
}

/** 几号在当月不存在时（如 2 月 30 日、月末）取当月最后一天。 */
function clampedDate(year: number, month: number, day: number) {
  return isoOf(year, month, Math.min(day, daysInMonth(year, month)));
}

function findWorkday(
  isoDate: string,
  step: 1 | -1,
  isRestDay: RestDayPredicate,
) {
  let date = isoDate;
  for (let i = 0; i < maxShiftDays && isRestDay(date); i += 1) {
    date = addDays(date, step);
  }
  return date;
}

function shiftForHoliday(
  isoDate: string,
  schedule: RecurringSchedule,
  isRestDay: RestDayPredicate,
) {
  if (schedule.holidayShift === "none") return isoDate;
  return findWorkday(
    isoDate,
    schedule.holidayShift === "next" ? 1 : -1,
    isRestDay,
  );
}

/** 某个月按每月规则算出的到期日。 */
function monthlyDueDate(
  year: number,
  month: number,
  schedule: RecurringSchedule,
  isRestDay: RestDayPredicate,
) {
  if (schedule.dayRule === "first_workday") {
    return findWorkday(isoOf(year, month, 1), 1, isRestDay);
  }
  if (schedule.dayRule === "last_workday") {
    return findWorkday(
      isoOf(year, month, daysInMonth(year, month)),
      -1,
      isRestDay,
    );
  }
  return shiftForHoliday(
    clampedDate(year, month, schedule.dayOfMonth ?? recurringMonthEndDay),
    schedule,
    isRestDay,
  );
}

/** 从包含 fromDate 的周期之前一个周期开始，依次产出每个周期的到期日（已按休息日调整）。 */
function* dueDatesFrom(
  schedule: RecurringSchedule,
  isRestDay: RestDayPredicate,
  fromDate: string,
): Generator<string> {
  const from = parseIsoDate(fromDate);
  if (schedule.frequency === "weekly") {
    const weekday = schedule.weekday ?? 1;
    const offset = (weekday - from.getUTCDay() + 7) % 7;
    let nominal = addDays(fromDate, offset - 7);
    for (;;) {
      yield shiftForHoliday(nominal, schedule, isRestDay);
      nominal = addDays(nominal, 7);
    }
  }
  if (schedule.frequency === "yearly") {
    for (let year = from.getUTCFullYear() - 1; ; year += 1) {
      yield shiftForHoliday(
        clampedDate(
          year,
          schedule.month ?? 1,
          schedule.dayOfMonth ?? recurringMonthEndDay,
        ),
        schedule,
        isRestDay,
      );
    }
  }
  let year = from.getUTCFullYear();
  let month = from.getUTCMonth(); // 上个月（1 起算）
  if (month === 0) {
    year -= 1;
    month = 12;
  }
  for (;;) {
    yield monthlyDueDate(year, month, schedule, isRestDay);
    month += 1;
    if (month > 12) {
      year += 1;
      month = 1;
    }
  }
}

function isWithinSchedule(isoDate: string, schedule: RecurringSchedule) {
  return (
    isoDate >= schedule.startDate &&
    (schedule.endDate === null || isoDate <= schedule.endDate)
  );
}

/** fromDate（含）到 toDate（含）之间的到期日，按日期升序。 */
export function listDueDates(
  schedule: RecurringSchedule,
  isRestDay: RestDayPredicate,
  fromDate: string,
  toDate: string,
): string[] {
  const dates: string[] = [];
  // 调整后的日期可能早于上一个周期的日期（提前），所以多看一个周期再停。
  const stopAfter = addDays(toDate, maxShiftDays + 7);
  for (const date of dueDatesFrom(schedule, isRestDay, fromDate)) {
    if (date > stopAfter) break;
    if (
      date >= fromDate &&
      date <= toDate &&
      isWithinSchedule(date, schedule) &&
      !dates.includes(date)
    ) {
      dates.push(date);
    }
  }
  return dates.sort();
}

/** fromDate（含）之后的 count 个到期日；规则已结束时可能不足 count 个。 */
export function nextDueDates(
  schedule: RecurringSchedule,
  isRestDay: RestDayPredicate,
  fromDate: string,
  count: number,
): string[] {
  const from = fromDate > schedule.startDate ? fromDate : schedule.startDate;
  const dates: string[] = [];
  let periods = 0;
  for (const date of dueDatesFrom(schedule, isRestDay, from)) {
    periods += 1;
    // 提前调整可能让相邻两期顺序颠倒，多看一期再停；规则结束或看了太多期也停。
    if (
      dates.length > count ||
      periods > maxPeriods ||
      (schedule.endDate !== null &&
        date > addDays(schedule.endDate, maxShiftDays))
    ) {
      break;
    }
    if (
      date >= from &&
      isWithinSchedule(date, schedule) &&
      !dates.includes(date)
    ) {
      dates.push(date);
    }
  }
  return dates.sort().slice(0, count);
}
