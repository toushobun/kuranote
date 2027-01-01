/** 共用的格式化文案（金额、名称兜底等）。 */
export const format = {
  transactions: {
    categoryAndMore: "{label}等",
  },
  accounts: {
    otherType: "其他",
    unnamed: "名称未设置",
    yuanAmount: "{amount}元",
  },
  activityLogDisplay: {
    summaryWithDate: "{summaryTitle} · {month}月{day}日",
  },
  recurringFormat: {
    dueDateLong: "{prefix}{month}月{day}日（{weekday}）",
    dayOfMonth: "{day} 日",
    monthAndDay: "{month} 月 {day}",
  },
} as const;
