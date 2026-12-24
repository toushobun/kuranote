import { describe, expect, it } from "vitest";

import type { RecurringSchedule } from "internal/recurring";

import {
  formatDueDateLong,
  formatDueDateShort,
  formatSchedule,
  formatScheduleDate,
  formatYearMonth,
} from "./recurringFormat";

const base: RecurringSchedule = {
  dayOfMonth: 27,
  dayRule: "fixed",
  endDate: null,
  frequency: "monthly",
  holidayCountry: "jp",
  holidayShift: "next",
  month: null,
  startDate: "2026-12-01",
  weekday: null,
};

describe("recurringFormat", () => {
  it("到期日格式", () => {
    expect(formatDueDateShort("2026-12-28")).toBe("12/28（周一）");
    expect(formatDueDateLong("2027-03-01", 2027)).toBe("3月1日（周一）");
    expect(formatDueDateLong("2027-03-01", 2026)).toBe("2027年3月1日（周一）");
  });

  it("每月规则", () => {
    expect(formatSchedule(base)).toBe("每月 27 日 · 遇休息日顺延");
    expect(formatScheduleDate(base)).toBe("27 日 · 遇休息日顺延");
    expect(
      formatSchedule({ ...base, dayOfMonth: 31, holidayShift: "none" }),
    ).toBe("每月月末");
    expect(formatSchedule({ ...base, dayRule: "last_workday" })).toBe(
      "每月最后一个工作日",
    );
  });

  it("每周、每年规则", () => {
    expect(
      formatSchedule({
        ...base,
        frequency: "weekly",
        holidayShift: "previous",
        weekday: 1,
      }),
    ).toBe("每周一 · 遇休息日提前");
    expect(
      formatSchedule({
        ...base,
        dayOfMonth: 15,
        frequency: "yearly",
        holidayShift: "none",
        month: 3,
      }),
    ).toBe("每年 3 月 15 日");
  });

  it("年月", () => {
    expect(formatYearMonth("2026-12-01")).toBe("2026年12月");
  });
});
