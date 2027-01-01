import type {
  TransactionFilterRecordType,
  TransactionGroupBy,
  TransactionSpecialStatusFilterValue,
} from "types/transactions";
import {
  transactionSpecialStatuses,
  transactionSpecialStatusLabels,
} from "internal/transaction";
import { translate } from "i18n/translate";

type GroupOption = {
  label: string;
  value: TransactionGroupBy;
};

type RecordTypeOption = {
  label: string;
  value: TransactionFilterRecordType;
};

export const timeGroupOptions = [
  {
    label: translate("transactionFilter.timeGroupOptions.year.label"),
    value: "year",
  },
  {
    label: translate("transactionFilter.timeGroupOptions.quarter.label"),
    value: "quarter",
  },
  {
    label: translate("transactionFilter.timeGroupOptions.month.label"),
    value: "month",
  },
  {
    label: translate("transactionFilter.timeGroupOptions.week.label"),
    value: "week",
  },
  {
    label: translate("transactionFilter.timeGroupOptions.day.label"),
    value: "day",
  },
] as const satisfies readonly GroupOption[];

/** 账户持有人：筛选项与「按持有人」分组共用（#909）。 */
export const holderFilterLabel = translate(
  "transactionFilter.holderFilterLabel",
);
/** 「成员」筛的是记录人（created_by），筛选项与分组共用（#1310）。 */
export const memberFilterLabel = translate(
  "transactionFilter.memberFilterLabel",
);

export const otherGroupOptions = [
  {
    label: translate(
      "transactionFilter.otherGroupOptions.parentCategory.label",
    ),
    value: "parentCategory",
  },
  {
    label: translate("transactionFilter.otherGroupOptions.category.label"),
    value: "category",
  },
  {
    label: translate("transactionFilter.otherGroupOptions.account.label"),
    value: "account",
  },
  { label: holderFilterLabel, value: "holder" },
  {
    label: translate("transactionFilter.otherGroupOptions.merchant.label"),
    value: "merchant",
  },
  { label: memberFilterLabel, value: "member" },
  {
    label: translate("transactionFilter.otherGroupOptions.specialStatus.label"),
    value: "specialStatus",
  },
] as const satisfies readonly GroupOption[];

/** 筛选抽屉与明细页条件标签的文案（#1310）。 */
export const transactionFilterMessages = {
  account: translate("transactionFilter.account"),
  accountPickerTitle: translate("transactionFilter.accountPickerTitle"),
  allLabel: translate("transactionFilter.allLabel"),
  allParentCategory: (name: string) =>
    translate("transactionFilter.allParentCategory", { name }),
  apply: translate("transactionFilter.apply"),
  category: translate("transactionFilter.category"),
  categoryPickerTitle: translate("transactionFilter.categoryPickerTitle"),
  categorySearchPlaceholder: translate(
    "transactionFilter.categorySearchPlaceholder",
  ),
  categorySearchResult: (count: number) =>
    translate("transactionFilter.categorySearchResult", {
      count: String(count),
    }),
  clearAll: translate("transactionFilter.clearAll"),
  clearValue: (label: string) =>
    translate("transactionFilter.clearValue", { label }),
  close: translate("transactionFilter.close"),
  closePicker: (title: string) =>
    translate("transactionFilter.closePicker", { title }),
  date: translate("transactionFilter.date"),
  dateFrom: translate("transactionFilter.dateFrom"),
  dateFromPicker: translate("transactionFilter.dateFromPicker"),
  dateTo: translate("transactionFilter.dateTo"),
  dateToPicker: translate("transactionFilter.dateToPicker"),
  group: translate("transactionFilter.group"),
  loadFailed: translate("transactionFilter.loadFailed"),
  merchant: translate("transactionFilter.merchant"),
  merchantPickerTitle: translate("transactionFilter.merchantPickerTitle"),
  noCategories: translate("transactionFilter.noCategories"),
  noResults: translate("transactionFilter.noResults"),
  pickRow: (label: string, value: string) => `${label}：${value}`,
  removeChip: (label: string) =>
    translate("transactionFilter.removeChip", { label }),
  reset: translate("transactionFilter.reset"),
  specialStatus: translate("transactionFilter.specialStatus"),
  title: translate("transactionFilter.title"),
  type: translate("transactionFilter.type"),
} as const;

export type TransactionFilterDatePreset =
  | "all"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export const datePresetOptions = [
  {
    label: translate("transactionFilter.datePresetOptions.all.label"),
    value: "all",
  },
  {
    label: translate("transactionFilter.datePresetOptions.thisMonth.label"),
    value: "thisMonth",
  },
  {
    label: translate("transactionFilter.datePresetOptions.lastMonth.label"),
    value: "lastMonth",
  },
  {
    label: translate("transactionFilter.datePresetOptions.thisYear.label"),
    value: "thisYear",
  },
  {
    label: translate("transactionFilter.datePresetOptions.custom.label"),
    value: "custom",
  },
] as const satisfies readonly {
  label: string;
  value: TransactionFilterDatePreset;
}[];

export const recordTypeOptions = [
  {
    label: translate("transactionFilter.recordTypeOptions.all.label"),
    value: "all",
  },
  {
    label: translate("transactionFilter.recordTypeOptions.expense.label"),
    value: "expense",
  },
  {
    label: translate("transactionFilter.recordTypeOptions.income.label"),
    value: "income",
  },
  {
    label: translate("transactionFilter.recordTypeOptions.transfer.label"),
    value: "transfer",
  },
] as const satisfies readonly RecordTypeOption[];

export const specialStatusFilterOptions = [
  ...transactionSpecialStatuses.map((value) => ({
    label: transactionSpecialStatusLabels[value],
    value,
  })),
] satisfies readonly {
  label: string;
  value: TransactionSpecialStatusFilterValue;
}[];
