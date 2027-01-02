import type { LocaleMessages } from "../../localeMessagesType";

export const transactionDateTimePicker = {
  calendarLabel: "記録日",
  close: "完了",
  dateLabel: "日付",
  fieldLabel: "日時",
  monthPickerLabel: "年月を選ぶ",
  nextMonth: "翌月",
  openPicker: "記録日時を選ぶ",
  previousMonth: "前月",
  selectMonth: "年月を決定",
  selectTime: "時刻を選ぶ",
  timeLabel: "時刻",
  today: "今日",
  todayShort: "今",
  noDate: "日付を選んでください",
  confirm: "決定",
  yearMonth: "{year}年{month}月",
  yearOption: "{year}年",
  yearOptionAria: "{year}年を選ぶ",
  monthOption: "{month}月",
  monthOptionAria: "{month}月を選ぶ",
  accessibleDate: "{year}年{month}月{day}日",
  todayDate: "今日 {month}月{day}日",
  fullDateWithWeekday:
    "{year}年{month}月{day}日 {weekday, select, sun {日曜日} mon {月曜日} tue {火曜日} wed {水曜日} thu {木曜日} fri {金曜日} other {土曜日}}",
} as const satisfies LocaleMessages["transactionDateTimePicker"];
