import { activityLogMessages as m } from "config/activityLogMessages";
import { serverFallbackTimeZone } from "config/dateTime";
import type {
  ActivityLogNames,
  ActivityMember,
  ActivityRecordSnapshot,
  ActivityRecordSummary,
  ActivityTarget,
  LedgerActivity,
} from "internal/activityLog";
import { formatAmount } from "utils/accounts";

const partsFormat = new Intl.DateTimeFormat("zh-CN", {
  day: "numeric",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "numeric",
  timeZone: serverFallbackTimeZone,
  year: "numeric",
});

function timeParts(value: Date) {
  return Object.fromEntries(
    partsFormat.formatToParts(value).map((part) => [part.type, part.value]),
  );
}

function dayKey(value: Date) {
  const parts = timeParts(value);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** 例：09:41。 */
export function formatActivityTime(value: string) {
  const parts = timeParts(new Date(value));
  return `${parts.hour}:${parts.minute}`;
}

function formatDayLabel(value: Date, now: Date) {
  if (dayKey(value) === dayKey(now)) return m.today;
  if (dayKey(value) === dayKey(new Date(now.getTime() - 86_400_000)))
    return m.yesterday;
  const parts = timeParts(value);
  return `${parts.month}月${parts.day}日`;
}

/** 详情里的时间：今天 08:12、12月20日 21:10。 */
export function formatActivityDateTime(value: string, now: Date = new Date()) {
  return `${formatDayLabel(new Date(value), now)} ${formatActivityTime(value)}`;
}

/** 单个对象的标题行：商家名（或账户周转 / 余额变更）· 记录日期。 */
export function getActivityTargetHeading(
  target: ActivityTarget,
  names: ActivityLogNames,
) {
  const summary = target.after ?? target.before;
  if (!summary) return "";
  const parts = timeParts(new Date(summary.transactionAt));
  return `${summaryTitle(summary, names)} · ${parts.month}月${parts.day}日`;
}

/** 批量操作详情里每一笔：「全家 · ¥1,280」。 */
export function getSingleTargetText(
  target: ActivityTarget,
  names: ActivityLogNames,
) {
  const summary = target.after ?? target.before;
  if (!summary) return "";
  const amount = summaryAmount(summary, names);
  const title = summaryTitle(summary, names);
  return amount ? `${title} · ${amount}` : title;
}

/** 按天分组（今天 / 昨天 / 12月20日），保持原有顺序。 */
export function groupActivitiesByDay(
  activities: readonly LedgerActivity[],
  now: Date = new Date(),
) {
  const groups: { key: string; label: string; activities: LedgerActivity[] }[] =
    [];
  for (const activity of activities) {
    const date = new Date(activity.createdAt);
    const key = dayKey(date);
    const last = groups.at(-1);
    if (last?.key === key) last.activities.push(activity);
    else
      groups.push({
        activities: [activity],
        key,
        label: formatDayLabel(date, now),
      });
  }
  return groups;
}

export function getActivityMember(
  members: Record<string, ActivityMember>,
  userId: string | null,
): ActivityMember | null {
  return userId ? (members[userId] ?? null) : null;
}

/** 「修改了记录」「删除了 12 笔记录」等动作文案。 */
export function getActivityVerb(activity: LedgerActivity) {
  if (activity.undoOf) return m.verbs.undo;
  const changes = new Set(activity.targets.map((target) => target.change));
  if (activity.targetCount === 1) return m.verbs[activity.targets[0].change];
  if (changes.size === 1) {
    const [change] = changes;
    if (change === "create") return m.verbs.batchCreate(activity.targetCount);
    if (change === "update") return m.verbs.batchUpdate(activity.targetCount);
    if (change === "delete") return m.verbs.batchDelete(activity.targetCount);
  }
  return m.verbs.batch(activity.targetCount);
}

/** 撤回确认弹窗标题里的「修改」「删除」等。 */
export function getActivityUndoLabel(activity: LedgerActivity) {
  return activity.targetCount === 1
    ? m.undoActionLabels[activity.targets[0].change]
    : m.undoActionLabels.batch;
}

function summaryTitle(summary: ActivityRecordSummary, names: ActivityLogNames) {
  if (summary.type === "normal") {
    return (
      (summary.merchantId ? names.merchants[summary.merchantId] : null) ??
      m.recordTypes.noMerchant
    );
  }
  return m.recordTypes[summary.type];
}

function summaryAmount(
  summary: ActivityRecordSummary,
  names: ActivityLogNames,
) {
  if (summary.amount === null) return null;
  const currency = summary.accountId
    ? names.accounts[summary.accountId]?.currency
    : undefined;
  return formatAmount(summary.amount, currency ?? "JPY");
}

/** 列表第二行：「全家 · ¥1,280 → ¥1,580」「12 笔记录」。 */
export function getActivityTargetText(
  activity: LedgerActivity,
  names: ActivityLogNames,
) {
  if (activity.targetCount !== 1) return m.recordCount(activity.targetCount);
  const target = activity.targets[0];
  const summary = target.after ?? target.before;
  if (!summary) return "";
  const title = summaryTitle(summary, names);
  const after = summaryAmount(summary, names);
  const before = target.before ? summaryAmount(target.before, names) : null;
  if (target.change === "update" && before && after && before !== after) {
    return `${title} · ${before} → ${after}`;
  }
  return after ? `${title} · ${after}` : title;
}

export type ActivityUndoView =
  | { kind: "available"; undoableCount: number; blockedCount: number }
  | { kind: "blocked"; target: ActivityTarget }
  | { kind: "undone" }
  | { kind: "none" };

/** 撤回按钮的状态：整条能撤几笔、不能撤时取第一个原因。 */
export function getActivityUndoView(
  activity: LedgerActivity,
): ActivityUndoView {
  if (activity.undoneAt) return { kind: "undone" };
  if (activity.undoOf) return { kind: "none" };
  const undoable = activity.targets.filter(
    (target) => target.undoStatus === "ok",
  );
  // 超过 50 个对象时只返回前 50 个的状态，其余按可撤回计。
  const hiddenCount = activity.targetCount - activity.targets.length;
  if (undoable.length > 0) {
    return {
      blockedCount: activity.targets.length - undoable.length,
      kind: "available",
      undoableCount: undoable.length + hiddenCount,
    };
  }
  const blocked = activity.targets.find(
    (target) => target.undoStatus !== "expired" && target.undoStatus !== "done",
  );
  return blocked ? { kind: "blocked", target: blocked } : { kind: "none" };
}

/** 不能撤回的原因（一句话）。 */
export function getActivityBlockedReason(target: ActivityTarget) {
  switch (target.undoStatus) {
    case "changed":
      return m.undoUnavailable.changed;
    case "linked":
      return m.undoUnavailable.linked;
    case "forbidden":
      return m.undoUnavailable.forbidden;
    case "expired":
      return m.undoUnavailable.expired;
    default:
      return null;
  }
}

function snapshotAmount(snapshot: ActivityRecordSnapshot) {
  if (snapshot.type === "normal") {
    return snapshot.items.reduce((sum, item) => sum + item.amount, 0);
  }
  if (snapshot.type === "transfer") {
    return (
      snapshot.items.find(
        (item) => item.categoryId === null && (item.balanceDelta ?? 0) < 0,
      )?.amount ?? 0
    );
  }
  return snapshot.items[0]?.balanceDelta ?? 0;
}

function snapshotAccountIds(snapshot: ActivityRecordSnapshot) {
  if (snapshot.type === "normal") {
    return snapshot.payments.map((payment) => payment.accountId);
  }
  // 账户周转：转出 → 转入。
  return [...snapshot.items]
    .filter((item) => item.accountId && item.categoryId === null)
    .sort((a, b) => (a.balanceDelta ?? 0) - (b.balanceDelta ?? 0))
    .map((item) => item.accountId as string);
}

function formatDate(value: string) {
  const parts = timeParts(new Date(value));
  return `${parts.month}月${parts.day}日 ${parts.hour}:${parts.minute}`;
}

export type ActivityDiffRow = { label: string; before: string; after: string };

/** 修改详情的「改前 → 改后」，只列有变化的项目。 */
export function buildActivityDiffRows(
  before: ActivityRecordSnapshot,
  after: ActivityRecordSnapshot,
  names: ActivityLogNames,
): ActivityDiffRow[] {
  const currency = (snapshot: ActivityRecordSnapshot) => {
    const accountId = snapshotAccountIds(snapshot)[0];
    return (accountId ? names.accounts[accountId]?.currency : null) ?? "JPY";
  };
  const value = (text: string | null | undefined) => text || m.emptyValue;
  const rows: ActivityDiffRow[] = [
    {
      after: formatAmount(snapshotAmount(after), currency(after)),
      before: formatAmount(snapshotAmount(before), currency(before)),
      label: m.diffLabels.amount,
    },
    {
      after: value(after.merchantId ? names.merchants[after.merchantId] : null),
      before: value(
        before.merchantId ? names.merchants[before.merchantId] : null,
      ),
      label: m.diffLabels.merchant,
    },
    {
      after: value(
        after.items
          .map((item) =>
            item.categoryId ? names.categories[item.categoryId] : null,
          )
          .filter(Boolean)
          .join("、"),
      ),
      before: value(
        before.items
          .map((item) =>
            item.categoryId ? names.categories[item.categoryId] : null,
          )
          .filter(Boolean)
          .join("、"),
      ),
      label: m.diffLabels.category,
    },
    {
      after: value(
        snapshotAccountIds(after)
          .map((id) => names.accounts[id]?.name)
          .join(" → "),
      ),
      before: value(
        snapshotAccountIds(before)
          .map((id) => names.accounts[id]?.name)
          .join(" → "),
      ),
      label: m.diffLabels.account,
    },
    {
      after: formatDate(after.transactionAt),
      before: formatDate(before.transactionAt),
      label: m.diffLabels.date,
    },
    {
      after: value(after.note),
      before: value(before.note),
      label: m.diffLabels.note,
    },
    {
      after: m.photoCount(after.attachments.length),
      before: m.photoCount(before.attachments.length),
      label: m.diffLabels.photos,
    },
  ];
  return rows.filter((row) => row.before !== row.after);
}
