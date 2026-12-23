import type { ThemeColorKey } from "theme/themeColorTokens";

/** 操作记录（#1324）的对象种类：记录、商家、分类、账户。 */
export const activityEntityTypes = ["merchant", "category", "account"] as const;
export type ActivityEntityType = (typeof activityEntityTypes)[number];
export type ActivityTargetType = "transaction_record" | ActivityEntityType;

export type ActivityChange = "create" | "update" | "delete" | "restore";

/**
 * 对象现在能不能撤回（服务端判断）：
 * ok 可以；changed 之后又被改过或删除；linked 有退款 / 报销关联；
 * forbidden 没有权限；expired 过了撤回期限；done 已撤回或本身是撤回。
 */
export type ActivityUndoStatus =
  | "ok"
  | "changed"
  | "linked"
  | "forbidden"
  | "expired"
  | "done";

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

/** 商家 / 分类 / 账户的快照（只有对应种类的字段）。 */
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

export type ActivityTarget = ActivityRecordTarget | ActivityEntityTarget;

export function isRecordTarget(
  target: ActivityTarget,
): target is ActivityRecordTarget {
  return target.targetType === "transaction_record";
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

export type ActivityLogPage = {
  activities: LedgerActivity[];
  members: Record<string, ActivityMember>;
  names: ActivityLogNames;
  nextCursor: ActivityLogCursor | null;
};

export type ActivityUndoResult = { undone: number; skipped: number };
