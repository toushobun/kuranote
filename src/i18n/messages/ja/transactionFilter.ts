import type { LocaleMessages } from "../../localeMessagesType";

export const transactionFilter = {
  timeGroupOptions: {
    year: {
      label: "年",
    },
    quarter: {
      label: "四半期",
    },
    month: {
      label: "月",
    },
    week: {
      label: "週",
    },
    day: {
      label: "日",
    },
  },
  holderFilterLabel: "名義人",
  memberFilterLabel: "記録者",
  otherGroupOptions: {
    parentCategory: {
      label: "大分類",
    },
    category: {
      label: "小分類",
    },
    account: {
      label: "口座",
    },
    merchant: {
      label: "お店",
    },
    specialStatus: {
      label: "特別な状態",
    },
  },
  account: "口座",
  accountPickerTitle: "口座を選ぶ",
  allLabel: "すべて",
  allParentCategory: "{name}すべて",
  apply: "結果を見る",
  category: "カテゴリ",
  categoryPickerTitle: "カテゴリを選ぶ",
  categorySearchPlaceholder: "カテゴリを検索",
  categorySearchResult: "検索結果 · {count} 件",
  clearAll: "クリア",
  clearValue: "{label}の絞り込みを外す",
  close: "絞り込みを閉じる",
  closePicker: "{title}を閉じる",
  date: "日付",
  dateFrom: "開始日",
  dateFromPicker: "開始日を選ぶ",
  dateTo: "終了日",
  dateToPicker: "終了日を選ぶ",
  group: "グループ",
  loadFailed:
    "絞り込み結果を読み込めませんでした。しばらくしてからもう一度お試しください。",
  merchant: "お店",
  merchantPickerTitle: "お店を選ぶ",
  noCategories: "カテゴリがありません",
  noResults: "条件に合う記録が見つかりません。",
  removeChip: "絞り込み条件を外す：{label}",
  reset: "リセット",
  specialStatus: "特別な状態",
  title: "絞り込み",
  type: "収支の種類",
  datePresetOptions: {
    all: {
      label: "すべて",
    },
    thisMonth: {
      label: "今月",
    },
    lastMonth: {
      label: "先月",
    },
    thisYear: {
      label: "今年",
    },
    custom: {
      label: "期間を指定",
    },
  },
  recordTypeOptions: {
    all: {
      label: "すべて",
    },
    expense: {
      label: "支出",
    },
    income: {
      label: "収入",
    },
    transfer: {
      label: "振替",
    },
  },
} as const satisfies LocaleMessages["transactionFilter"];
