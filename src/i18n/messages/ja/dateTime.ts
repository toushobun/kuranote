import type { LocaleMessages } from "../../localeMessagesType";

export const dateTime = {
  year: "{year}年",
  yearMonth: "{year}年{month}月",
  yearQuarter: "{year}年 第{quarter}四半期",
  fullDate: "{year}年{month}月{day}日",
  weekOf: "{year}年{month}月{day}日の週",
  monthDay: "{month}月{day}日",
  fullDateTime: "{year}/{month}/{day} {hour}:{minute}",
  monthDayTime: "{month}月{day}日 {hour}:{minute}",
  dayWithWeekday: "{day}日（{weekday}）",
  today: "今日",
  yesterday: "昨日",
  tomorrow: "明日",
  weekdays: {
    sun: "日",
    mon: "月",
    tue: "火",
    wed: "水",
    thu: "木",
    fri: "金",
    sat: "土",
  },
} as const satisfies LocaleMessages["dateTime"];
