import type { RecurringSchedule } from "internal/recurring/entity/recurringSchedule";
import type { ThemeColorKey } from "theme/themeColorTokens";

/** 操作记录（#1324）的对象种类：记录、商家、分类、账户、商家分类，以及只记录不能撤回的账本设置、成员、邀请、导入、定期记账。 */
export const activityEntityTypes = [
  "merchant",
  "category",
  "account",
  "merchant_tag",
] as const;
export type ActivityEntityType = (typeof activityEntityTypes)[number];
export const activitySettingTypes = [
  "ledger",
  "member",
  "invite",
  "import",
  "recurring",
] as const;
export type ActivitySettingType = (typeof activitySettingTypes)[number];
export type ActivityTargetType =
  | "transaction_record"
  | ActivityEntityType
  | ActivitySettingType;

/** 列表筛选：「记录」含导入，「商家」含商家分类，「账本」含账本设置、成员、邀请，「定期记账」单独一项。 */
export const activityFilterTypes = [
  "transaction_record",
  "merchant",
  "category",
  "account",
  "ledger",
  "recurring",
] as const;
export type ActivityFilterType = (typeof activityFilterTypes)[number];

export type ActivityChange = "create" | "update" | "delete" | "restore";

/**
 * 对象现在能不能撤回（服务端判断）：
 * ok 可以；changed 之后又被改过或删除；linked 有退款 / 报销关联；
 * forbidden 没有权限；expired 过了撤回期限；done 已撤回或本身是撤回；
 * unsupported 只记录、不能撤回（账本设置、成员、邀请、导入）。
 */
export type ActivityUndoStatus =
  | "ok"
  | "changed"
  | "linked"
  | "forbidden"
  | "expired"
  | "done"
  | "unsupported";

export type TransactionRecordType =
  | "normal"
  | "transfer"
  | "balance_adjustment";

/** 快照过期后仍保留的一行摘要。 */
export type ActivityRecordSummary = {
  type: TransactionRecordType;
  merchantId: string | null;
  transactionAt: string;
  amount: number | null;
  accountId: string | null;
};

export type ActivitySnapshotItem = {
  id: string;
  accountId: string | null;
  categoryId: string | null;
  amount: number;
  balanceDelta: number | null;
};

/** 改前 / 改后的完整快照（只在撤回期限内、单个对象的操作里返回）。 */
export type ActivityRecordSnapshot = {
  type: TransactionRecordType;
  status: "active" | "deleted";
  transactionAt: string;
  merchantId: string | null;
  note: string | null;
  items: ActivitySnapshotItem[];
  payments: { accountId: string; amount: number }[];
  attachments: { id: string }[];
};

export type ActivityRecordTarget = {
  targetType: "transaction_record";
  targetId: string;
  change: ActivityChange;
  before: ActivityRecordSummary | null;
  after: ActivityRecordSummary | null;
  undoStatus: ActivityUndoStatus;
  beforeSnapshot: ActivityRecordSnapshot | null;
  afterSnapshot: ActivityRecordSnapshot | null;
};

/** 商家 / 分类 / 账户的摘要：名称、是否归档，分类还有收支类型与所属大分类。 */
export type ActivityEntitySummary = {
  name: string;
  archived: boolean;
  /** 分类：expense / income；账户：账户种类。 */
  kind: string | null;
  parentId: string | null;
};

/** 商家 / 分类 / 账户 / 商家分类的快照（只有对应种类的字段）。 */
export type ActivityEntitySnapshot = {
  name: string;
  archived: boolean;
  note?: string | null;
  websiteUrl?: string | null;
  aliases?: { id: string; alias: string; preferred: boolean }[];
  tagIds?: string[];
  type?: string;
  parentId?: string | null;
  iconName?: string;
  color?: string | null;
  currency?: string;
  closingDay?: number | null;
  paymentDueDay?: number | null;
  creditLimit?: number | null;
  holders?: {
    userId: string | null;
    placeholderId: string | null;
    role: string;
    shareRatio: number | null;
  }[];
};

export type ActivityEntityTarget = {
  targetType: ActivityEntityType;
  targetId: string;
  change: ActivityChange;
  before: ActivityEntitySummary | null;
  after: ActivityEntitySummary | null;
  undoStatus: ActivityUndoStatus;
  beforeSnapshot: ActivityEntitySnapshot | null;
  afterSnapshot: ActivityEntitySnapshot | null;
};

/** 账本设置 / 成员 / 邀请 / 导入的摘要：账本名、成员名、待邀请成员名或导入文件名。 */
export type ActivitySettingSummary = {
  name: string;
  /** 成员、邀请的角色。 */
  role: string | null;
  /** 导入成功 / 失败的笔数。 */
  successCount: number | null;
  failureCount: number | null;
};

/** 账本设置、成员的快照（只有对应种类的字段）。 */
export type ActivitySettingSnapshot = {
  name?: string | null;
  baseCurrency?: string;
  specialStatusEnabled?: boolean;
  multiAccountPaymentEnabled?: boolean;
  /** 成员：用户 ID、角色、状态。 */
  userId?: string;
  role?: string;
  status?: string;
  /** 定期记账：开关、到期时、记账时间、结束日、日期规则与记什么的摘要。 */
  enabled?: boolean;
  /** 旧格式（日期规则放在 schedule 里之前）。 */
  frequency?: string;
  dueAction?: string;
  autoTime?: string;
  endDate?: string | null;
  /** 旧格式为只比较是否改过的字符串，显示时略过。 */
  schedule?: ActivityRecurringSchedule | string;
  content?: ActivityRecurringContent | string;
};

export type ActivityRecurringSchedule = RecurringSchedule;

/** 定期记账「记什么」的摘要。 */
export type ActivityRecurringContent = {
  type: "expense" | "income" | "transfer";
  merchantId: string | null;
  /** 付款账户（普通）或转出账户（账户周转）。 */
  accountId: string | null;
  targetAccountId: string | null;
  amount: number | null;
  categoryIds: string[];
  note: string | null;
};

export type ActivitySettingTarget = {
  targetType: ActivitySettingType;
  targetId: string;
  change: ActivityChange;
  before: ActivitySettingSummary | null;
  after: ActivitySettingSummary | null;
  undoStatus: ActivityUndoStatus;
  beforeSnapshot: ActivitySettingSnapshot | null;
  afterSnapshot: ActivitySettingSnapshot | null;
};

export type ActivityTarget =
  | ActivityRecordTarget
  | ActivityEntityTarget
  | ActivitySettingTarget;

export function isRecordTarget(
  target: ActivityTarget,
): target is ActivityRecordTarget {
  return target.targetType === "transaction_record";
}

export function isSettingTarget(
  target: ActivityTarget,
): target is ActivitySettingTarget {
  return (activitySettingTypes as readonly string[]).includes(
    target.targetType,
  );
}

export function isEntityTarget(
  target: ActivityTarget,
): target is ActivityEntityTarget {
  return (activityEntityTypes as readonly string[]).includes(target.targetType);
}

export type ActivityMember = {
  userId: string;
  name: string;
  color: ThemeColorKey | null;
  avatarUrl: string | null;
};

export type LedgerActivity = {
  id: string;
  actorUserId: string | null;
  /** 定期记账「自动记下」写入的记录：记账人显示为「定期记账」。 */
  recurringAuto: boolean;
  /** 经 API 令牌（#1402）写入：记账人后面标上「API」。 */
  viaApiToken: boolean;
  createdAt: string;
  undoOf: string | null;
  undoneAt: string | null;
  undoneBy: string | null;
  targetCount: number;
  targets: ActivityTarget[];
};

/** 显示用的名称（记录上引用的商家、分类、账户）。 */
export type ActivityLogNames = {
  accounts: Record<string, { name: string; currency: string }>;
  categories: Record<string, string>;
  merchants: Record<string, string>;
};

export type ActivityLogCursor = { createdAt: string; id: string };

/** 分组用的日期（东京时间）：YYYY-MM-DD。 */
export const activityDayPattern = /^\d{4}-\d{2}-\d{2}$/;

/** 某一天（东京时间，YYYY-MM-DD）的操作条数。 */
export type ActivityDayCount = { count: number; day: string };

export type ActivityLogPage = {
  activities: LedgerActivity[];
  members: Record<string, ActivityMember>;
  names: ActivityLogNames;
  nextCursor: ActivityLogCursor | null;
};

export type ActivityUndoResult = { undone: number; skipped: number };
