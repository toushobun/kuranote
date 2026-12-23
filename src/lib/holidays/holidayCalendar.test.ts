import { describe, expect, it } from "vitest";

import { getHolidayName, isRestDay } from "./holidayCalendar";

describe("holidayCalendar", () => {
  it("日本：周末、节日、银行年末年初休业算休息日", () => {
    expect(isRestDay("jp", "2027-01-11")).toBe(true); // 成人の日
    expect(isRestDay("jp", "2026-12-31")).toBe(true);
    expect(isRestDay("jp", "2027-01-03")).toBe(true);
    expect(isRestDay("jp", "2027-02-27")).toBe(true); // 周六
    expect(isRestDay("jp", "2026-12-30")).toBe(false);
    expect(isRestDay("jp", "2027-01-04")).toBe(false);
  });

  it("中国：调休补班日算工作日，节假日算休息日", () => {
    expect(isRestDay("cn", "2027-02-08")).toBe(true); // 春节
    expect(isRestDay("cn", "2027-02-14")).toBe(false); // 周日补班
    expect(isRestDay("cn", "2027-02-20")).toBe(true); // 普通周六
    expect(isRestDay("cn", "2027-02-22")).toBe(false);
  });

  it("返回节日名称，不是节日时为 null", () => {
    expect(getHolidayName("jp", "2027-01-01")).toBe("元日");
    expect(getHolidayName("cn", "2027-10-01")).toBe("国庆节");
    expect(getHolidayName("cn", "2027-02-14")).toBeNull();
    expect(getHolidayName("jp", "2027-01-05")).toBeNull();
  });
});
