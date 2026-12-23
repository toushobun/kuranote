import { describe, expect, it } from "vitest";

import { listHolidayOccurrences } from "./holidayCalendar";

function dateOf(
  occurrences: ReturnType<typeof listHolidayOccurrences>,
  key: string,
) {
  return occurrences.find((occurrence) => occurrence.key === key)?.startDateKey;
}

describe("listHolidayOccurrences", () => {
  it("农历节日换算成正确的公历日期", () => {
    const occurrences = listHolidayOccurrences(["CN"], [2027]);

    expect(dateOf(occurrences, "chineseNewYearEve")).toBe("2027-02-05");
    expect(dateOf(occurrences, "springFestival")).toBe("2027-02-06");
    expect(dateOf(occurrences, "lanternFestival")).toBe("2027-02-20");
    expect(dateOf(occurrences, "dragonBoatFestival")).toBe("2027-06-09");
    expect(dateOf(occurrences, "midAutumnFestival")).toBe("2027-09-15");
  });

  it("感恩节是 11 月第 4 个星期四", () => {
    expect(dateOf(listHolidayOccurrences(["US"], [2026]), "thanksgiving")).toBe(
      "2026-11-26",
    );
    expect(dateOf(listHolidayOccurrences(["US"], [2027]), "thanksgiving")).toBe(
      "2027-11-25",
    );
  });

  it("只列出所选国家的节日，几国共有的节日只出现一次", () => {
    const keys = listHolidayOccurrences(["JP", "US"], [2027]).map(
      (occurrence) => occurrence.key,
    );

    expect(keys).toContain("goldenWeek");
    expect(keys).toContain("halloween");
    expect(keys).not.toContain("springFestival");
    expect(keys.filter((key) => key === "christmas")).toHaveLength(1);
    expect(listHolidayOccurrences([], [2027])).toEqual([]);
  });

  it("大节日倒计时 6 个节点，其他节日 3 个，年末不倒计时", () => {
    const occurrences = listHolidayOccurrences(["CN", "JP"], [2027]);
    const find = (key: string) =>
      occurrences.find((occurrence) => occurrence.key === key);

    expect(find("springFestival")?.countdownDays).toEqual([30, 14, 7, 3, 2, 1]);
    expect(find("lanternFestival")?.countdownDays).toEqual([3, 2, 1]);
    expect(find("yearEnd")?.countdownDays).toEqual([]);
    expect(find("goldenWeek")).toMatchObject({
      days: 7,
      startDateKey: "2027-04-29",
    });
  });
});
