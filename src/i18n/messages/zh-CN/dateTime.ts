/** 日期时间的共用文案。weekdays 按周日到周六排列。 */
export const dateTime = {
  year: "{year}年",
  yearMonth: "{year}年{month}月",
  yearQuarter: "{year}年第{quarter}季度",
  fullDate: "{year}年{month}月{day}日",
  weekOf: "{year}年{month}月{day}日周",
  monthDay: "{month}月{day}日",
  fullDateTime: "{year}/{month}/{day} {hour}:{minute}",
  monthDayTime: "{month}月{day}日 {hour}:{minute}",
  dayWithWeekday: "{day}日（{weekday}）",
  today: "今天",
  yesterday: "昨天",
  tomorrow: "明天",
  weekdays: {
    sun: "周日",
    mon: "周一",
    tue: "周二",
    wed: "周三",
    thu: "周四",
    fri: "周五",
    sat: "周六",
  },
} as const;
