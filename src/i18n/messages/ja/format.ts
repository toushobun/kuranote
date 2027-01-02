import type { LocaleMessages } from "../../localeMessagesType";

export const format = {
  transactions: {
    categoryAndMore: "{label} ほか",
  },
  accounts: {
    otherType: "その他",
    unnamed: "名前未設定",
    yuanAmount: "{amount} 元",
  },
  activityLogDisplay: {
    summaryWithDate: "{summaryTitle} · {month}月{day}日",
  },
  recurringFormat: {
    dueDateLong: "{prefix}{month}月{day}日（{weekday}）",
    dayOfMonth: "{day} 日",
    monthAndDay: "{month} 月 {day}",
  },
} as const satisfies LocaleMessages["format"];
