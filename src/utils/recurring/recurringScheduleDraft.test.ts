import { describe, expect, it } from "vitest";

import {
  changeRecurringFrequency,
  defaultHolidayCountry,
  defaultRecurringSchedule,
  monthEndDate,
  monthStartDate,
} from "./recurringScheduleDraft";

describe("recurringScheduleDraft", () => {
  it("默认每月今天的日子、遇休息日顺延、从本月开始", () => {
    expect(defaultRecurringSchedule("2026-12-23", "jp")).toEqual({
      dayOfMonth: 23,
      dayRule: "fixed",
      endDate: null,
      frequency: "monthly",
      holidayCountry: "jp",
      holidayShift: "next",
      month: null,
      startDate: "2026-12-01",
      weekday: null,
    });
  });

  it("切换频率时按今天带入日期", () => {
    const monthly = {
      ...defaultRecurringSchedule("2026-12-23", "cn"),
      dayRule: "last_workday" as const,
      holidayShift: "previous" as const,
    };
    expect(changeRecurringFrequency(monthly, "weekly", "2026-12-23")).toEqual(
      expect.objectContaining({
        dayOfMonth: null,
        dayRule: "fixed",
        frequency: "weekly",
        holidayShift: "previous",
        weekday: 3,
      }),
    );
    expect(changeRecurringFrequency(monthly, "yearly", "2026-12-23")).toEqual(
      expect.objectContaining({
        dayOfMonth: 23,
        frequency: "yearly",
        month: 12,
      }),
    );
    expect(changeRecurringFrequency(monthly, "monthly", "2026-12-23")).toBe(
      monthly,
    );
  });

  it("月初、月末与默认节假日国家", () => {
    expect(monthStartDate(2027, 2)).toBe("2027-02-01");
    expect(monthEndDate(2028, 2)).toBe("2028-02-29");
    expect(defaultHolidayCountry("CNY")).toBe("cn");
    expect(defaultHolidayCountry("JPY")).toBe("jp");
  });
});
