import type {
  TransactionFilterRecordType,
  TransactionGroupBy,
  TransactionSpecialStatusFilterValue,
} from "types/transactions";
import {
  transactionSpecialStatuses,
  transactionSpecialStatusLabels,
} from "internal/transaction";

type GroupOption = {
  label: string;
  value: TransactionGroupBy;
};

type RecordTypeOption = {
  label: string;
  value: TransactionFilterRecordType;
};

export const timeGroupOptions = [
  { label: "年", value: "year" },
  { label: "季", value: "quarter" },
  { label: "月", value: "month" },
  { label: "周", value: "week" },
  { label: "日", value: "day" },
] as const satisfies readonly GroupOption[];

/** 账户持有人：筛选项与「按持有人」分组共用（#909）。 */
export const holderFilterLabel = "持有人";
/** 「成员」筛的是记录人（created_by），筛选项与分组共用（#1310）。 */
export const memberFilterLabel = "记录人";

export const otherGroupOptions = [
  { label: "大分类", value: "parentCategory" },
  { label: "小分类", value: "category" },
  { label: "账户", value: "account" },
  { label: holderFilterLabel, value: "holder" },
  { label: "商家", value: "merchant" },
  { label: memberFilterLabel, value: "member" },
  { label: "特殊状态", value: "specialStatus" },
] as const satisfies readonly GroupOption[];

/** 筛选抽屉与明细页条件标签的文案（#1310）。 */
export const transactionFilterMessages = {
  account: "账户",
  accountPickerTitle: "选择账户",
  allLabel: "全部",
  allParentCategory: (name: string) => `全部${name}`,
  apply: "查看结果",
  category: "分类",
  categoryNotFound: (keyword: string) => `没有找到“${keyword}”`,
  categoryPickerTitle: "选择分类",
  categorySearchPlaceholder: "搜索分类",
  categorySearchResult: (count: number) => `搜索结果 · ${count} 个`,
  clearAll: "清除",
  clearValue: (label: string) => `去掉${label}筛选`,
  close: "关闭筛选",
  closePicker: (title: string) => `关闭${title}`,
  date: "日期",
  dateFrom: "开始日期",
  dateFromPicker: "选择开始日期",
  dateTo: "结束日期",
  dateToPicker: "选择结束日期",
  group: "分组",
  loadFailed: "筛选结果读取失败，请稍后重试。",
  merchant: "商家",
  merchantPickerTitle: "选择商家",
  noCategories: "没有分类",
  noResults: "没有找到符合条件的流水。",
  pickRow: (label: string, value: string) => `${label}：${value}`,
  removeChip: (label: string) => `去掉筛选条件：${label}`,
  reset: "重置",
  specialStatus: "特殊状态",
  title: "筛选",
  type: "收支类型",
} as const;

export type TransactionFilterDatePreset =
  | "all"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export const datePresetOptions = [
  { label: "全部", value: "all" },
  { label: "本月", value: "thisMonth" },
  { label: "上月", value: "lastMonth" },
  { label: "今年", value: "thisYear" },
  { label: "自定义", value: "custom" },
] as const satisfies readonly {
  label: string;
  value: TransactionFilterDatePreset;
}[];

export const recordTypeOptions = [
  { label: "全部", value: "all" },
  { label: "支出", value: "expense" },
  { label: "收入", value: "income" },
  { label: "转账", value: "transfer" },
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
