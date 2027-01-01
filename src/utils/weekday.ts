import { translate } from "i18n/translate";

/** 星期的 key，下标与 Date#getDay() 一致（0 = 周日）。 */
export const weekdayKeys = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
] as const;

/** 星期名，day 与 Date#getDay() 一致（0 = 周日）。 */
export function weekdayLabel(day: number) {
  const key = weekdayKeys[day];
  if (key === undefined) throw new RangeError(`无效的星期：${day}`);
  return translate(`dateTime.weekdays.${key}`);
}

/** 周日到周六的星期名。 */
export function weekdayLabels() {
  return weekdayKeys.map((key) => translate(`dateTime.weekdays.${key}`));
}
