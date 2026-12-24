import type {
  RecurringFrequency,
  RecurringHolidayCountry,
  RecurringSchedule,
} from "internal/recurring";

function parts(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return { day, month, year };
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function weekdayOf(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay();
}

/** 某月 1 日。 */
export function monthStartDate(year: number, month: number) {
  return `${year}-${pad(month)}-01`;
}

/** 某月最后一天。 */
export function monthEndDate(year: number, month: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(last)}`;
}

/** 日期所在的年、月。 */
export function yearMonthOf(isoDate: string) {
  const { month, year } = parts(isoDate);
  return { month, year };
}

/** 账本本位币是人民币时默认中国节假日，其余默认日本。 */
export function defaultHolidayCountry(
  baseCurrency: string,
): RecurringHolidayCountry {
  return baseCurrency === "CNY" ? "cn" : "jp";
}

/** 新增时的默认规则：每月今天这个日子、遇休息日顺延、从本月开始、不结束。 */
export function defaultRecurringSchedule(
  today: string,
  holidayCountry: RecurringHolidayCountry,
): RecurringSchedule {
  const { day, month, year } = parts(today);
  return {
    dayOfMonth: day,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry,
    holidayShift: "next",
    month: null,
    startDate: monthStartDate(year, month),
    weekday: null,
  };
}

/** 切换重复频率：日期按今天重新带入，休息日调整、节假日、开始结束保留。 */
export function changeRecurringFrequency(
  schedule: RecurringSchedule,
  frequency: RecurringFrequency,
  today: string,
): RecurringSchedule {
  if (frequency === schedule.frequency) return schedule;
  const { day, month } = parts(today);
  return {
    ...schedule,
    dayOfMonth: frequency === "weekly" ? null : day,
    dayRule: "fixed",
    frequency,
    month: frequency === "yearly" ? month : null,
    weekday: frequency === "weekly" ? weekdayOf(today) : null,
  };
}
