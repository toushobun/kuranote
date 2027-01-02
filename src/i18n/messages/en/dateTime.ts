import type { LocaleMessages } from "../../localeMessagesType";

export const dateTime = {
  year: "{year}",
  yearMonth: "{month}/{year}",
  yearQuarter: "Q{quarter} {year}",
  fullDate: "{month}/{day}/{year}",
  weekOf: "Week of {month}/{day}/{year}",
  monthDay: "{month}/{day}",
  fullDateTime: "{month}/{day}/{year} {hour}:{minute}",
  monthDayTime: "{month}/{day} {hour}:{minute}",
  dayWithWeekday: "{day} ({weekday})",
  today: "Today",
  yesterday: "Yesterday",
  tomorrow: "Tomorrow",
  weekdays: {
    sun: "Sun",
    mon: "Mon",
    tue: "Tue",
    wed: "Wed",
    thu: "Thu",
    fri: "Fri",
    sat: "Sat",
  },
} as const satisfies LocaleMessages["dateTime"];
