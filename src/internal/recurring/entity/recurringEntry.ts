import type { TransactionPayment } from "internal/transaction";

import type {
  RecurringDueAction,
  RecurringSchedule,
} from "./recurringSchedule";

/**
 * 普通记录的内容（不含日期）。
 * 「提醒我记账」时明细的分类、金额可以先空着（null = 待输入），记账时再填；「自动记下」必须填好。
 */
export type RecurringNormalTemplate = {
  type: "expense" | "income";
  merchantId: string | null;
  note: string | null;
  items: {
    categoryId: string | null;
    amount: number | null;
    specialStatus: "pendingReimbursement" | null;
  }[];
  payments: TransactionPayment[];
};

/** 账户周转（信用卡还款等）的内容（不含日期）。金额 0 = 待输入。 */
export type RecurringTransferTemplate = {
  type: "transfer";
  accountId: string;
  transferTargetAccountId: string;
  transferAmount: number;
  transferTargetAmount: number | null;
  transferFeeAmount: number | null;
  note: string | null;
};

export type RecurringTemplate =
  | RecurringNormalTemplate
  | RecurringTransferTemplate;

/** 内容都填好了（「自动记下」的条件）：明细都有分类和金额，转账金额大于 0。 */
export function isCompleteRecurringTemplate(template: RecurringTemplate) {
  if (template.type === "transfer") return template.transferAmount > 0;
  return template.items.every(
    (item) => item.categoryId !== null && item.amount !== null,
  );
}

/** 内容用到的分类、账户、商家。 */
export function recurringTemplateReferences(template: RecurringTemplate) {
  if (template.type === "transfer") {
    return {
      accountIds: [template.accountId, template.transferTargetAccountId],
      categoryIds: [],
      merchantIds: [],
    };
  }
  return {
    accountIds: template.payments.map((payment) => payment.accountId),
    categoryIds: template.items.flatMap((item) => item.categoryId ?? []),
    merchantIds: template.merchantId ? [template.merchantId] : [],
  };
}

/** 自动记下的时间（当地时间 HH:MM）。 */
export const recurringDefaultAutoTime = "12:00";

export const recurringNameMaxLength = 50;

export type RecurringEntry = {
  id: string;
  createdBy: string;
  /** 自己起的名字；没起时显示商家或账户。 */
  name: string | null;
  enabled: boolean;
  dueAction: RecurringDueAction;
  autoTime: string;
  /** 到期日从这天起才算。 */
  generateFrom: string;
  schedule: RecurringSchedule;
  template: RecurringTemplate;
};

/** 定期记账一条规则在页面上需要的信息。 */
export type RecurringEntryView = RecurringEntry & {
  canEdit: boolean;
  /** 今天（含）之后的下一个到期日；规则已结束时为 null。 */
  nextDueDate: string | null;
  /** 已到期、还没记也没跳过的日期，按日期升序。 */
  pendingDates: string[];
};

/** 新增 / 修改时提交的内容。 */
export type RecurringEntryInput = {
  name: string | null;
  enabled: boolean;
  dueAction: RecurringDueAction;
  autoTime: string;
  schedule: RecurringSchedule;
  template: RecurringTemplate;
};
