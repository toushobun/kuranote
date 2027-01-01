import { getSolarDateFromLunar } from "chinese-days";

import type {
  HolidayCountdownDays,
  HolidayKey,
} from "lib/homeGreeting/greetingCopy";
import type { HomeGreetingHolidayCountry } from "internal/user";
import { shiftDateKey } from "utils/transactions";

/** 某一年里一个节日的日期：从 startDateKey 起连续 days 天。 */
export type HolidayOccurrence = {
  /** 提前这些天数时显示倒计时。 */
  countdownDays: readonly HolidayCountdownDays[];
  days: number;
  key: HolidayKey;
  startDateKey: string;
};

/** 大节日提前 1 个月 / 2 周 / 1 周 / 3 / 2 / 1 天倒计时，其他节日只提前 3 / 2 / 1 天。 */
const countdownDaysByKind = {
  major: [30, 14, 7, 3, 2, 1],
  minor: [3, 2, 1],
  // 12/31 前一天已有圣诞、当天之后就是元旦，不另做倒计时。
  none: [],
} as const satisfies Record<string, readonly HolidayCountdownDays[]>;

type HolidayDefinition = {
  countries: readonly HomeGreetingHolidayCountry[];
  countdown?: keyof typeof countdownDaysByKind;
  days?: number;
  key: HolidayKey;
  startDateKey: (year: number) => string | null;
};

function fixedDate(month: number, day: number) {
  return (year: number) =>
    `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** 农历日期换算成公历；查不到时（超出数据范围）不显示这个节日。 */
function lunarDate(month: number, day: number) {
  return (year: number) =>
    getSolarDateFromLunar(
      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    ).date ?? null;
}

/** 11 月第 4 个星期四。 */
function thanksgivingDate(year: number) {
  const firstWeekday = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  const firstThursday = 1 + ((4 - firstWeekday + 7) % 7);
  return fixedDate(11, firstThursday + 21)(year);
}

/** 同一天有多个节日时按这里的顺序取第一个（中国 → 日本 → 美国）。 */
const holidayDefinitions: readonly HolidayDefinition[] = [
  {
    countries: ["CN", "JP", "US"],
    key: "newYear",
    countdown: "major",
    startDateKey: fixedDate(1, 1),
  },
  {
    countries: ["CN"],
    key: "chineseNewYearEve",
    startDateKey: (year) => {
      const springFestival = lunarDate(1, 1)(year);
      return springFestival ? shiftDateKey(springFestival, -1) : null;
    },
  },
  {
    countries: ["CN"],
    key: "springFestival",
    countdown: "major",
    startDateKey: lunarDate(1, 1),
  },
  { countries: ["CN"], key: "lanternFestival", startDateKey: lunarDate(1, 15) },
  { countries: ["CN"], key: "labourDay", startDateKey: fixedDate(5, 1) },
  {
    countries: ["CN"],
    key: "dragonBoatFestival",
    startDateKey: lunarDate(5, 5),
  },
  { countries: ["CN"], key: "qixi", startDateKey: lunarDate(7, 7) },
  {
    countries: ["CN"],
    key: "midAutumnFestival",
    countdown: "major",
    startDateKey: lunarDate(8, 15),
  },
  {
    countries: ["CN"],
    key: "nationalDay",
    countdown: "major",
    startDateKey: fixedDate(10, 1),
  },
  { countries: ["JP"], key: "hinamatsuri", startDateKey: fixedDate(3, 3) },
  {
    countries: ["JP"],
    days: 7,
    key: "goldenWeek",
    countdown: "major",
    startDateKey: fixedDate(4, 29),
  },
  { countries: ["JP"], key: "tanabata", startDateKey: fixedDate(7, 7) },
  {
    countries: ["JP"],
    days: 4,
    key: "obon",
    countdown: "major",
    startDateKey: fixedDate(8, 13),
  },
  {
    countries: ["JP", "US"],
    key: "valentinesDay",
    startDateKey: fixedDate(2, 14),
  },
  { countries: ["US"], key: "independenceDay", startDateKey: fixedDate(7, 4) },
  { countries: ["US"], key: "halloween", startDateKey: fixedDate(10, 31) },
  {
    countries: ["US"],
    key: "thanksgiving",
    countdown: "major",
    startDateKey: thanksgivingDate,
  },
  {
    countries: ["JP", "US"],
    key: "christmas",
    countdown: "major",
    startDateKey: fixedDate(12, 25),
  },
  {
    countries: ["JP", "US"],
    countdown: "none",
    key: "yearEnd",
    startDateKey: fixedDate(12, 31),
  },
];

/**
 * 列出所选国家在给定年份里的节日（按 holidayDefinitions 的顺序）。
 * 农历换算的数据较大，只在服务端调用，把结果传给首页。
 */
export function listHolidayOccurrences(
  countries: readonly HomeGreetingHolidayCountry[],
  years: readonly number[],
): HolidayOccurrence[] {
  return years.flatMap((year) =>
    holidayDefinitions.flatMap((definition) => {
      if (
        !definition.countries.some((country) => countries.includes(country))
      ) {
        return [];
      }
      const startDateKey = definition.startDateKey(year);
      return startDateKey
        ? [
            {
              countdownDays:
                countdownDaysByKind[definition.countdown ?? "minor"],
              days: definition.days ?? 1,
              key: definition.key,
              startDateKey,
            },
          ]
        : [];
    }),
  );
}
