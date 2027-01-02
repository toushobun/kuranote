import type { LocaleMessages } from "../../localeMessagesType";

export const format = {
  transactions: {
    categoryAndMore: "{label} and more",
  },
  accounts: {
    otherType: "Other",
    unnamed: "Unnamed",
    yuanAmount: "{amount} yuan",
  },
  activityLogDisplay: {
    summaryWithDate: "{summaryTitle} · {month}/{day}",
  },
  recurringFormat: {
    dueDateLong: "{prefix}{month}/{day} ({weekday})",
    dayOfMonth: "Day {day}",
    monthAndDay: "{month}/{day}",
  },
} as const satisfies LocaleMessages["format"];
