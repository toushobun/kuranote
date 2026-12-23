import "server-only";

import holidayJp from "@holiday-jp/holiday_jp";
import chineseDays from "chinese-days/dist/chinese-days.json";

/**
 * 中国、日本的法定节假日与休息日判断（#1350），日期一律用 YYYY-MM-DD 字符串。
 * 数据来自依赖包（中国含国务院调休补班），每年公布新安排后升级依赖即可。
 * 数据只在服务端使用：日本数据约 230KB，不打进浏览器。
 */
export const holidayCountries = ["cn", "jp"] as const;
export type HolidayCountry = (typeof holidayCountries)[number];

const japanHolidays: Record<string, { name: string } | undefined> =
  holidayJp.holidays;
const chinaHolidays: Record<string, string> = chineseDays.holidays;
const chinaWorkdays: Record<string, string> = chineseDays.workdays;
// 日本银行 12/31～1/3 休业（1/1 本身是节日），还款日、发薪日都按银行营业日算。
const japanBankHolidays = new Set(["12-31", "01-02", "01-03"]);

function isWeekend(isoDate: string) {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

/** 法定节日名称（中国取中文名；日本取日文名）；不是节日时为 null。 */
export function getHolidayName(
  country: HolidayCountry,
  isoDate: string,
): string | null {
  if (country === "jp") return japanHolidays[isoDate]?.name ?? null;
  // 格式：「Spring Festival,春节,4」
  return chinaHolidays[isoDate]?.split(",")[1] ?? null;
}

/** 这一天是否休息（周末、法定节假日；中国的调休补班日算工作日）。 */
export function isRestDay(country: HolidayCountry, isoDate: string): boolean {
  if (country === "cn") {
    if (chinaWorkdays[isoDate]) return false;
    return Boolean(chinaHolidays[isoDate]) || isWeekend(isoDate);
  }
  return (
    isWeekend(isoDate) ||
    Boolean(japanHolidays[isoDate]) ||
    japanBankHolidays.has(isoDate.slice(5))
  );
}
