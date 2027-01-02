import type { LocaleMessages } from "../../localeMessagesType";

export const transactionFilter = {
  timeGroupOptions: {
    year: {
      label: "Year",
    },
    quarter: {
      label: "Quarter",
    },
    month: {
      label: "Month",
    },
    week: {
      label: "Week",
    },
    day: {
      label: "Day",
    },
  },
  holderFilterLabel: "Holder",
  memberFilterLabel: "Recorded by",
  otherGroupOptions: {
    parentCategory: {
      label: "Main category",
    },
    category: {
      label: "Subcategory",
    },
    account: {
      label: "Account",
    },
    merchant: {
      label: "Merchant",
    },
    specialStatus: {
      label: "Special status",
    },
  },
  account: "Account",
  accountPickerTitle: "Choose accounts",
  allLabel: "All",
  allParentCategory: "All {name}",
  apply: "Show results",
  category: "Category",
  categoryPickerTitle: "Choose categories",
  categorySearchPlaceholder: "Search categories",
  categorySearchResult: "Results · {count}",
  clearAll: "Clear",
  clearValue: "Remove {label} filter",
  close: "Close filters",
  closePicker: "Close {title}",
  date: "Date",
  dateFrom: "Start date",
  dateFromPicker: "Choose start date",
  dateTo: "End date",
  dateToPicker: "Choose end date",
  group: "Group by",
  loadFailed: "Could not load filtered results. Please try again later.",
  merchant: "Merchant",
  merchantPickerTitle: "Choose merchants",
  noCategories: "No categories",
  noResults: "No records match these filters.",
  removeChip: "Remove filter: {label}",
  reset: "Reset",
  specialStatus: "Special status",
  title: "Filters",
  type: "Type",
  datePresetOptions: {
    all: {
      label: "All",
    },
    thisMonth: {
      label: "This month",
    },
    lastMonth: {
      label: "Last month",
    },
    thisYear: {
      label: "This year",
    },
    custom: {
      label: "Custom",
    },
  },
  recordTypeOptions: {
    all: {
      label: "All",
    },
    expense: {
      label: "Expense",
    },
    income: {
      label: "Income",
    },
    transfer: {
      label: "Transfer",
    },
  },
} as const satisfies LocaleMessages["transactionFilter"];
