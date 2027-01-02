import type { LocaleMessages } from "../../localeMessagesType";

export const transactionDateTimePicker = {
  calendarLabel: "Record date",
  close: "Done",
  dateLabel: "Date",
  fieldLabel: "Time",
  monthPickerLabel: "Choose month",
  nextMonth: "Next month",
  openPicker: "Choose record time",
  previousMonth: "Previous month",
  selectMonth: "Set month",
  selectTime: "Choose time",
  timeLabel: "Time",
  today: "Today",
  todayShort: "T",
  noDate: "Choose a date",
  confirm: "OK",
  yearMonth: "{month}/{year}",
  yearOption: "{year}",
  yearOptionAria: "Choose {year}",
  monthOption: "{month}",
  monthOptionAria: "Choose month {month}",
  accessibleDate: "{month}/{day}/{year}",
  todayDate: "Today {month}/{day}",
  fullDateWithWeekday:
    "{weekday, select, sun {Sunday} mon {Monday} tue {Tuesday} wed {Wednesday} thu {Thursday} fri {Friday} other {Saturday}}, {month}/{day}/{year}",
} as const satisfies LocaleMessages["transactionDateTimePicker"];
