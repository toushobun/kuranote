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
    get label() {
      return translate("transactionFilter.timeGroupOptions.year.label");
    },
    value: "year",
  },
  {
    get label() {
      return translate("transactionFilter.timeGroupOptions.quarter.label");
    },
    value: "quarter",
  },
  {
    get label() {
      return translate("transactionFilter.timeGroupOptions.month.label");
    },
    value: "month",
  },
  {
    get label() {
      return translate("transactionFilter.timeGroupOptions.week.label");
    },
    value: "week",
  },
  {
    get label() {
      return translate("transactionFilter.timeGroupOptions.day.label");
    },
    value: "day",
  },
] as const satisfies readonly GroupOption[];

/** 账户持有人：筛选项与「按持有人」分组共用（#909）。 */
export function getHolderFilterLabel(): string {
  return translate("transactionFilter.holderFilterLabel");
}
/** 「成员」筛的是记录人（created_by），筛选项与分组共用（#1310）。 */
export function getMemberFilterLabel(): string {
  return translate("transactionFilter.memberFilterLabel");
}

export const otherGroupOptions = [
  {
    get label() {
      return translate(
        "transactionFilter.otherGroupOptions.parentCategory.label",
      );
    },
    value: "parentCategory",
  },
  {
    get label() {
      return translate("transactionFilter.otherGroupOptions.category.label");
    },
    value: "category",
  },
  {
    get label() {
      return translate("transactionFilter.otherGroupOptions.account.label");
    },
    value: "account",
  },
  {
    get label() {
      return getHolderFilterLabel();
    },
    value: "holder",
  },
  {
    get label() {
      return translate("transactionFilter.otherGroupOptions.merchant.label");
    },
    value: "merchant",
  },
  {
    get label() {
      return getMemberFilterLabel();
    },
    value: "member",
  },
  {
    get label() {
      return translate(
        "transactionFilter.otherGroupOptions.specialStatus.label",
      );
    },
    value: "specialStatus",
  },
] as const satisfies readonly GroupOption[];

/** 筛选抽屉与明细页条件标签的文案（#1310）。 */
export const transactionFilterMessages = {
  get account() {
    return translate("transactionFilter.account");
  },
  get accountPickerTitle() {
    return translate("transactionFilter.accountPickerTitle");
  },
  get allLabel() {
    return translate("transactionFilter.allLabel");
  },
  allParentCategory: (name: string) =>
    translate("transactionFilter.allParentCategory", { name }),
  get apply() {
    return translate("transactionFilter.apply");
  },
  get category() {
    return translate("transactionFilter.category");
  },
  get categoryPickerTitle() {
    return translate("transactionFilter.categoryPickerTitle");
  },
  get categorySearchPlaceholder() {
    return translate("transactionFilter.categorySearchPlaceholder");
  },
  categorySearchResult: (count: number) =>
    translate("transactionFilter.categorySearchResult", {
      count: String(count),
    }),
  get clearAll() {
    return translate("transactionFilter.clearAll");
  },
  clearValue: (label: string) =>
    translate("transactionFilter.clearValue", { label }),
  get close() {
    return translate("transactionFilter.close");
  },
  closePicker: (title: string) =>
    translate("transactionFilter.closePicker", { title }),
  get date() {
    return translate("transactionFilter.date");
  },
  get dateFrom() {
    return translate("transactionFilter.dateFrom");
  },
  get dateFromPicker() {
    return translate("transactionFilter.dateFromPicker");
  },
  get dateTo() {
    return translate("transactionFilter.dateTo");
  },
  get dateToPicker() {
    return translate("transactionFilter.dateToPicker");
  },
  get group() {
    return translate("transactionFilter.group");
  },
  get loadFailed() {
    return translate("transactionFilter.loadFailed");
  },
  get merchant() {
    return translate("transactionFilter.merchant");
  },
  get merchantPickerTitle() {
    return translate("transactionFilter.merchantPickerTitle");
  },
  get noCategories() {
    return translate("transactionFilter.noCategories");
  },
  get noResults() {
    return translate("transactionFilter.noResults");
  },
  pickRow: (label: string, value: string) => `${label}：${value}`,
  removeChip: (label: string) =>
    translate("transactionFilter.removeChip", { label }),
  get reset() {
    return translate("transactionFilter.reset");
  },
  get specialStatus() {
    return translate("transactionFilter.specialStatus");
  },
  get title() {
    return translate("transactionFilter.title");
  },
  get type() {
    return translate("transactionFilter.type");
  },
} as const;

export type TransactionFilterDatePreset =
  | "all"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export const datePresetOptions = [
  {
    get label() {
      return translate("transactionFilter.datePresetOptions.all.label");
    },
    value: "all",
  },
  {
    get label() {
      return translate("transactionFilter.datePresetOptions.thisMonth.label");
    },
    value: "thisMonth",
  },
  {
    get label() {
      return translate("transactionFilter.datePresetOptions.lastMonth.label");
    },
    value: "lastMonth",
  },
  {
    get label() {
      return translate("transactionFilter.datePresetOptions.thisYear.label");
    },
    value: "thisYear",
  },
  {
    get label() {
      return translate("transactionFilter.datePresetOptions.custom.label");
    },
    value: "custom",
  },
] as const satisfies readonly {
  label: string;
  value: TransactionFilterDatePreset;
}[];

export const recordTypeOptions = [
  {
    get label() {
      return translate("transactionFilter.recordTypeOptions.all.label");
    },
    value: "all",
  },
  {
    get label() {
      return translate("transactionFilter.recordTypeOptions.expense.label");
    },
    value: "expense",
  },
  {
    get label() {
      return translate("transactionFilter.recordTypeOptions.income.label");
    },
    value: "income",
  },
  {
    get label() {
      return translate("transactionFilter.recordTypeOptions.transfer.label");
    },
    value: "transfer",
  },
] as const satisfies readonly RecordTypeOption[];

export const specialStatusFilterOptions = [
  ...transactionSpecialStatuses.map((value) => ({
    get label() {
      return transactionSpecialStatusLabels[value];
    },
    value,
  })),
] satisfies readonly {
  label: string;
  value: TransactionSpecialStatusFilterValue;
}[];
