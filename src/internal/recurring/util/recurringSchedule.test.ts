import { describe, expect, it } from "vitest";

import type { RecurringSchedule } from "internal/recurring/entity/recurringSchedule";

import { listDueDates, nextDueDates } from "./recurringSchedule";

// 测试用休息日：周末 + 2026-12-31、2027-01-01～01-03、2027-01-11、2027-02-11、2027-02-23。
const holidays = new Set([
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
  "2027-01-03",
  "2027-01-11",
  "2027-02-11",
  "2027-02-23",
]);
const isRestDay = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6 || holidays.has(date);
};

function schedule(overrides: Partial<RecurringSchedule>): RecurringSchedule {
  return {
    dayOfMonth: 27,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "jp",
    holidayShift: "next",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
    ...overrides,
  };
}

describe("nextDueDates", () => {
  it("每月固定日期遇休息日顺延", () => {
    expect(nextDueDates(schedule({}), isRestDay, "2026-12-23", 3)).toEqual([
      "2026-12-28",
      "2027-01-27",
      "2027-03-01",
    ]);
  });

  it("每月固定日期遇休息日提前、不调整", () => {
    expect(
      nextDueDates(
        schedule({ holidayShift: "previous" }),
        isRestDay,
        "2027-02-01",
        1,
      ),
    ).toEqual(["2027-02-26"]);
    expect(
      nextDueDates(
        schedule({ holidayShift: "none" }),
        isRestDay,
        "2027-02-01",
        1,
      ),
    ).toEqual(["2027-02-27"]);
  });

  it("月末与不存在的日期取当月最后一天", () => {
    expect(
      nextDueDates(
        schedule({ dayOfMonth: 31, holidayShift: "none" }),
        isRestDay,
        "2027-02-01",
        2,
      ),
    ).toEqual(["2027-02-28", "2027-03-31"]);
    expect(
      nextDueDates(
        schedule({ dayOfMonth: 30, holidayShift: "none" }),
        isRestDay,
        "2027-02-01",
        1,
      ),
    ).toEqual(["2027-02-28"]);
  });

  it("每月第一个、最后一个工作日", () => {
    expect(
      nextDueDates(
        schedule({ dayRule: "first_workday" }),
        isRestDay,
        "2026-12-23",
        2,
      ),
    ).toEqual(["2027-01-04", "2027-02-01"]);
    expect(
      nextDueDates(
        schedule({ dayRule: "last_workday" }),
        isRestDay,
        "2027-01-01",
        2,
      ),
    ).toEqual(["2027-01-29", "2027-02-26"]);
  });

  it("每周周几，遇节日顺延", () => {
    expect(
      nextDueDates(
        schedule({ frequency: "weekly", weekday: 1 }),
        isRestDay,
        "2027-01-05",
        2,
      ),
    ).toEqual(["2027-01-12", "2027-01-18"]);
  });

  it("每年几月几号", () => {
    expect(
      nextDueDates(
        schedule({ dayOfMonth: 23, frequency: "yearly", month: 2 }),
        isRestDay,
        "2026-12-23",
        2,
      ),
    ).toEqual(["2027-02-24", "2028-02-23"]);
  });

  it("从开始月份算起，到结束日期为止", () => {
    expect(
      nextDueDates(
        schedule({ endDate: "2027-02-28", startDate: "2027-01-01" }),
        isRestDay,
        "2026-12-01",
        5,
      ),
    ).toEqual(["2027-01-27"]);
  });
});

describe("listDueDates", () => {
  it("列出期间内的到期日", () => {
    expect(
      listDueDates(schedule({}), isRestDay, "2026-12-01", "2027-02-28"),
    ).toEqual(["2026-12-28", "2027-01-27"]);
  });

  it("上个月的日期顺延到本月时也算在期间内", () => {
    expect(
      listDueDates(
        schedule({ dayOfMonth: 31, startDate: "2026-12-01" }),
        isRestDay,
        "2027-01-01",
        "2027-01-10",
      ),
    ).toEqual(["2027-01-04"]);
  });
});
