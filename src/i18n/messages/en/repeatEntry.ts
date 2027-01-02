import type { LocaleMessages } from "../../localeMessagesType";

export const repeatEntry = {
  title: "Record again",
  backToHome: "Back to home",
  periodTabs: "Period",
  periodLabels: {
    "1m": "Last month",
    "3m": "Last 3 months",
    "1y": "Last year",
  },
  pickMerchant: "Choose merchant",
  changeMerchant: "Change merchant",
  patterns: "Orders",
  loading: "Loading",
  empty:
    "No records in the {period, select, 1m {last month} 3m {last 3 months} other {last year}}",
  showYear: "View last year",
  count: "{count} times",
  itemCount: "{count} items",
  lastAmount: "Last {amount}",
} as const satisfies LocaleMessages["repeatEntry"];
