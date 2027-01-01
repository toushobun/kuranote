export const transactionFilter = {
  timeGroupOptions: {
    year: {
      label: "年",
    },
    quarter: {
      label: "季",
    },
    month: {
      label: "月",
    },
    week: {
      label: "周",
    },
    day: {
      label: "日",
    },
  },
  holderFilterLabel: "持有人",
  memberFilterLabel: "记录人",
  otherGroupOptions: {
    parentCategory: {
      label: "大分类",
    },
    category: {
      label: "小分类",
    },
    account: {
      label: "账户",
    },
    merchant: {
      label: "商家",
    },
    specialStatus: {
      label: "特殊状态",
    },
  },
  account: "账户",
  accountPickerTitle: "选择账户",
  allLabel: "全部",
  allParentCategory: "全部{name}",
  apply: "查看结果",
  category: "分类",
  categoryPickerTitle: "选择分类",
  categorySearchPlaceholder: "搜索分类",
  categorySearchResult: "搜索结果 · {count} 个",
  clearAll: "清除",
  clearValue: "去掉{label}筛选",
  close: "关闭筛选",
  closePicker: "关闭{title}",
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
  removeChip: "去掉筛选条件：{label}",
  reset: "重置",
  specialStatus: "特殊状态",
  title: "筛选",
  type: "收支类型",
  datePresetOptions: {
    all: {
      label: "全部",
    },
    thisMonth: {
      label: "本月",
    },
    lastMonth: {
      label: "上月",
    },
    thisYear: {
      label: "今年",
    },
    custom: {
      label: "自定义",
    },
  },
  recordTypeOptions: {
    all: {
      label: "全部",
    },
    expense: {
      label: "支出",
    },
    income: {
      label: "收入",
    },
    transfer: {
      label: "转账",
    },
  },
} as const;
