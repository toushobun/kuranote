import type { RecurringEntryView } from "internal/recurring";

import type { RecurringEntryDraft } from "./RecurringEntryEditor/RecurringEntryEditor";
import type { RecurringTemplateLookups } from "utils/recurring/recurringTemplateSummary";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** 定期记账 Story / 测试共用的示例数据。 */
export const recurringLookups: RecurringTemplateLookups = {
  accounts: [
    { currency: "JPY", id: id(1), name: "三井住友银行" },
    { currency: "JPY", id: id(2), name: "三井住友卡" },
  ],
  categories: [
    {
      id: id(3),
      name: "房租",
      parentId: null,
      parentName: null,
      type: "expense",
    },
  ],
  merchants: [{ icon_url: null, id: id(4), name: "東急住宅リース" }],
};

export const rentEntry: RecurringEntryView = {
  autoTime: "12:00",
  canEdit: true,
  createdBy: id(9),
  dueAction: "auto",
  enabled: true,
  name: "房租",
  generateFrom: "2026-12-01",
  id: id(10),
  nextDueDate: "2026-12-30",
  pendingDates: [],
  schedule: {
    dayOfMonth: null,
    dayRule: "last_workday",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "jp",
    holidayShift: "next",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
  },
  template: {
    items: [{ amount: 85000, categoryId: id(3), specialStatus: null }],
    merchantId: id(4),
    note: null,
    payments: [{ accountId: id(1), amount: null }],
    type: "expense",
  },
};

export const cardEntry: RecurringEntryView = {
  autoTime: "12:00",
  canEdit: true,
  createdBy: id(9),
  dueAction: "remind",
  enabled: true,
  name: null,
  generateFrom: "2026-12-01",
  id: id(11),
  nextDueDate: "2027-01-27",
  pendingDates: ["2026-12-28"],
  schedule: {
    dayOfMonth: 27,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "jp",
    holidayShift: "next",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
  },
  template: {
    accountId: id(1),
    note: null,
    transferAmount: 52300,
    transferFeeAmount: null,
    transferTargetAccountId: id(2),
    transferTargetAmount: null,
    type: "transfer",
  },
};

/** 编辑页的初始草稿。 */
export function draftOf(entry: RecurringEntryView): RecurringEntryDraft {
  return {
    autoTime: entry.autoTime,
    dueAction: entry.dueAction,
    enabled: entry.enabled,
    name: entry.name,
    schedule: entry.schedule,
    template: entry.template,
  };
}
