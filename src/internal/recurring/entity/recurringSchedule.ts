/** 定期记账（#1350）的重复规则。日期一律用 YYYY-MM-DD 字符串。 */
export const recurringFrequencies = ["monthly", "weekly", "yearly"] as const;
export type RecurringFrequency = (typeof recurringFrequencies)[number];

/** 每月的日期取法：固定几号 / 第一个工作日 / 最后一个工作日。每周、每年只用固定日期。 */
export const recurringDayRules = [
  "fixed",
  "first_workday",
  "last_workday",
] as const;
export type RecurringDayRule = (typeof recurringDayRules)[number];

/** 固定日期遇休息日：顺延到下一个工作日 / 提前到上一个工作日 / 不调整。 */
export const recurringHolidayShifts = ["next", "previous", "none"] as const;
export type RecurringHolidayShift = (typeof recurringHolidayShifts)[number];

export const recurringHolidayCountries = ["jp", "cn"] as const;
export type RecurringHolidayCountry =
  (typeof recurringHolidayCountries)[number];

/** 到期时：自动记下 / 提醒我记账。 */
export const recurringDueActions = ["auto", "remind"] as const;
export type RecurringDueAction = (typeof recurringDueActions)[number];

/** 每月 31 号表示「月末」：没有该日的月份取当月最后一天。 */
export const recurringMonthEndDay = 31;

export type RecurringSchedule = {
  frequency: RecurringFrequency;
  dayRule: RecurringDayRule;
  /** 每月 / 每年的几号（1–31）。 */
  dayOfMonth: number | null;
  /** 每年的几月（1–12）。 */
  month: number | null;
  /** 每周的周几（0=周日 … 6=周六）。 */
  weekday: number | null;
  holidayShift: RecurringHolidayShift;
  holidayCountry: RecurringHolidayCountry;
  /** 开始月份的第一天。 */
  startDate: string;
  /** 结束月份的最后一天；不结束时为 null。 */
  endDate: string | null;
};
