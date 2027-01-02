import { appMascotAvatarSrc } from "config/appName";
import { serverFallbackTimeZone } from "config/dateTime";
import {
  type ActivityDayCount,
  isEntityTarget,
  isRecordTarget,
  isSettingTarget,
  type ActivityEntitySnapshot,
  type ActivityEntityTarget,
  type ActivityEntityType,
  type ActivityLogNames,
  type ActivityMember,
  type ActivityRecordSnapshot,
  type ActivityRecordSummary,
  type ActivityRecordTarget,
  type ActivityRecurringContent,
  type ActivityRecurringSchedule,
  type ActivitySettingSnapshot,
  type ActivitySettingTarget,
  type ActivityTarget,
  type LedgerActivity,
} from "internal/activityLog";
import { accountTypeOptions } from "internal/account";
import { translate } from "i18n/translate";
import {
  formatSchedule,
  formatYearMonth,
} from "utils/recurring/recurringFormat";
import { ledgerRoleLabels } from "types/ledgers";
import { getDateKeyInTimeZone } from "utils/transactions";
import { weekdayLabel } from "utils/weekday";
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
  if (dayKey(value) === dayKey(now)) return translate("activityLog.today");
  if (dayKey(value) === dayKey(new Date(now.getTime() - 86_400_000)))
    return translate("activityLog.yesterday");
  const parts = timeParts(value);
  return translate("dateTime.monthDay", {
    month: parts.month,
    day: parts.day,
  });
}

/** 详情里的时间：今天 08:12、12月20日 21:10。 */
export function formatActivityDateTime(value: string, now: Date = new Date()) {
  return `${formatDayLabel(new Date(value), now)} ${formatActivityTime(value)}`;
}

function entityName(target: ActivityEntityTarget | ActivitySettingTarget) {
  const name = (target.after ?? target.before)?.name ?? "";
  return !name && target.targetType === "recurring"
    ? translate("activityLog.unnamed")
    : name;
}

function recurringLabel(
  labels: Record<string, string>,
  key: string | undefined,
) {
  return key ? (labels[key] ?? key) : translate("activityLog.emptyValue");
}

function roleLabel(role: string | null | undefined) {
  if (!role) return translate("activityLog.emptyValue");
  return ledgerRoleLabels[role as keyof typeof ledgerRoleLabels] ?? role;
}

/** 单个对象的标题行：商家名（或账户周转 / 余额变更）· 记录日期；商家等为「商家 · 全家」。 */
export function getActivityTargetHeading(
  target: ActivityTarget,
  names: ActivityLogNames,
) {
  if (!isRecordTarget(target)) {
    return `${translate(`activityLog.targetLabels.${target.targetType}`)} · ${entityName(target)}`;
  }
  const summary = target.after ?? target.before;
  if (!summary) return "";
  const parts = timeParts(new Date(summary.transactionAt));
  return translate("format.activityLogDisplay.summaryWithDate", {
    summaryTitle: summaryTitle(summary, names),
    month: parts.month,
    day: parts.day,
  });
}

/** 多个对象的详情里每一行：「全家 · ¥1,280」「商家 · 全家（已删除）」。 */
export function getSingleTargetText(
  target: ActivityTarget,
  names: ActivityLogNames,
) {
  if (isSettingTarget(target)) {
    return `${translate(`activityLog.targetLabels.${target.targetType}`)} · ${entityName(target)}`;
  }
  if (!isRecordTarget(target)) {
    const archived =
      target.change === "delete" ||
      (target.change === "update" && target.after?.archived);
    return `${translate(`activityLog.targetLabels.${target.targetType}`)} · ${entityName(target)}${
      archived ? translate("activityLog.archivedSuffix") : ""
    }`;
  }
  const summary = target.after ?? target.before;
  if (!summary) return "";
  const amount = summaryAmount(summary, names);
  const title = summaryTitle(summary, names);
  return amount ? `${title} · ${amount}` : title;
}

export type ActivityShape =
  | { kind: "records"; targets: ActivityRecordTarget[] }
  | {
      kind: "merge";
      entityType: ActivityEntityType;
      removed: ActivityEntityTarget;
      kept: ActivityEntityTarget | null;
      recordCount: number;
    }
  | { kind: "move"; target: ActivityEntityTarget }
  | {
      kind: "entities";
      entityType: ActivityEntityType;
      targets: ActivityEntityTarget[];
    }
  | { kind: "settings"; target: ActivitySettingTarget };

/** 看这次操作是记录的增删改、合并、移动分类，还是商家 / 分类 / 账户的增删改。 */
export function getActivityShape(activity: LedgerActivity): ActivityShape {
  const entities = activity.targets.filter(isEntityTarget);
  const records = activity.targets.filter(isRecordTarget);
  const [setting] = activity.targets.filter(isSettingTarget);
  if (setting && entities.length === 0 && records.length === 0) {
    return { kind: "settings", target: setting };
  }
  if (entities.length === 0) return { kind: "records", targets: records };

  // 删除商家分类时一起去掉了商家的关联：只显示商家分类。
  const tags = entities.filter(
    (target) => target.targetType === "merchant_tag",
  );
  if (tags.length > 0) {
    return { entityType: "merchant_tag", kind: "entities", targets: tags };
  }

  const removed = entities.find((target) => target.change === "delete");
  const kept = removed
    ? (entities.find(
        (target) =>
          target.change === "update" &&
          target.targetType === removed.targetType,
      ) ?? null)
    : null;
  const recordUpdates = records.filter((target) => target.change === "update");
  if (removed && (kept || recordUpdates.length > 0) && entities.length <= 2) {
    return {
      entityType: removed.targetType,
      kept,
      kind: "merge",
      recordCount: activity.targetCount - entities.length,
      removed,
    };
  }

  const [first] = entities;
  if (
    entities.length === 1 &&
    first.targetType === "category" &&
    first.change === "update" &&
    first.before &&
    first.after &&
    first.before.parentId !== first.after.parentId
  ) {
    return { kind: "move", target: first };
  }
  return {
    entityType: first.targetType,
    kind: "entities",
    targets: entities.filter(
      (target) => target.targetType === first.targetType,
    ),
  };
}

/** 撤回期限（7 天）。这一天及之后的日子放进「可撤回 · 7 天内」，可撤回的操作一定在里面。 */
const undoWindowMs = 7 * 86_400_000;

export const recentActivitySectionKey = "recent";

export type ActivityDayGroup = { count: number; day: string; label: string };

export type ActivitySection = {
  count: number;
  days: ActivityDayGroup[];
  key: string;
  label: string;
};

function dayGroupLabel(day: string, now: Date) {
  const today = getDateKeyInTimeZone(now.toISOString(), serverFallbackTimeZone);
  if (day === today) return translate("activityLog.today");
  const yesterday = getDateKeyInTimeZone(
    new Date(now.getTime() - 86_400_000).toISOString(),
    serverFallbackTimeZone,
  );
  if (day === yesterday) return translate("activityLog.yesterday");
  const [year, month, date] = day.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, date)).getUTCDay();
  return translate("activityLog.dayLabel", {
    month: String(month),
    day: String(date),
    weekday: weekdayLabel(weekday),
  });
}

/**
 * 每天的条数分成「可撤回 · 7 天内」一组与之前按月的各组（#1455）。
 * dayCounts 按日期新的在前（东京时间 YYYY-MM-DD）。
 */
export function groupActivityDays(
  dayCounts: readonly ActivityDayCount[],
  now: Date = new Date(),
): ActivitySection[] {
  const recentFrom = getDateKeyInTimeZone(
    new Date(now.getTime() - undoWindowMs).toISOString(),
    serverFallbackTimeZone,
  );
  const sections: ActivitySection[] = [];
  for (const { count, day } of dayCounts) {
    const recent = day >= recentFrom;
    const key = recent ? recentActivitySectionKey : day.slice(0, 7);
    let section = sections.at(-1);
    if (section?.key !== key) {
      const [year, month] = key.split("-").map(Number);
      section = {
        count: 0,
        days: [],
        key,
        label: recent
          ? translate("activityLog.recentSection")
          : translate("activityLog.monthLabel", {
              year: String(year),
              month: String(month),
            }),
      };
      sections.push(section);
    }
    section.count += count;
    section.days.push({ count, day, label: dayGroupLabel(day, now) });
  }
  return sections;
}

/** 操作记录里显示的操作人；viaAi = 经 API 令牌（该成员的 AI）完成，名字后加「AI」小标。 */
export type ActivityActor = ActivityMember & { viaAi: boolean };

/** 操作人：定期记账自动记下的显示为「定期记账」（吉祥物头像）；经 API 令牌写入的标为 AI 代为操作。 */
export function getActivityActor(
  members: Record<string, ActivityMember>,
  activity: Pick<
    LedgerActivity,
    "actorUserId" | "recurringAuto" | "viaApiToken"
  >,
): ActivityActor | null {
  if (activity.recurringAuto) {
    return {
      avatarUrl: appMascotAvatarSrc,
      color: null,
      name: translate("activityLog.recurringActor"),
      userId: recurringActorSeed,
      viaAi: false,
    };
  }
  const member = activity.actorUserId
    ? (members[activity.actorUserId] ?? null)
    : null;
  return member ? { ...member, viaAi: activity.viaApiToken } : null;
}

/** 读屏用的操作人名字（AI 代为操作时带上「AI」）。 */
export function getActivityActorLabel(actor: ActivityActor | null) {
  if (!actor) {
    return translate("activityLog.unknownMember");
  }
  return actor.viaAi
    ? translate("activityLog.apiTokenActor", { name: actor.name })
    : actor.name;
}

const recurringActorSeed = "recurring-entry";

/** 只判断哪些项目变了、不显示名称时用。 */
const emptyNames: ActivityLogNames = {
  accounts: {},
  categories: {},
  merchants: {},
};

function settingVerb(
  target: ActivitySettingTarget,
  actorUserId: string | null,
) {
  switch (target.targetType) {
    case "ledger":
      return translate("activityLog.verbs.setting.ledgerUpdate");
    case "member":
      if (target.change === "update")
        return translate("activityLog.verbs.setting.memberRole");
      if (target.change === "delete") {
        const userId = target.beforeSnapshot?.userId;
        return userId && userId === actorUserId
          ? translate("activityLog.verbs.setting.memberLeave")
          : translate("activityLog.verbs.setting.memberRemove");
      }
      return translate("activityLog.verbs.setting.memberJoin");
    case "invite":
      return target.change === "delete"
        ? translate("activityLog.verbs.setting.inviteRevoke")
        : translate("activityLog.verbs.setting.inviteCreate");
    case "import":
      return target.change === "delete"
        ? translate("activityLog.verbs.setting.importUndo")
        : translate("activityLog.verbs.setting.importCreate");
    case "recurring": {
      if (target.change === "create")
        return translate("activityLog.verbs.setting.recurringCreate");
      if (target.change === "delete")
        return translate("activityLog.verbs.setting.recurringDelete");
      const before = target.beforeSnapshot;
      const after = target.afterSnapshot;
      if (before && after && before.enabled !== after.enabled) {
        const others = buildSettingDiffRows(before, after, emptyNames).filter(
          (row) => row.label !== translate("activityLog.diffLabels.enabled"),
        );
        if (others.length === 0) {
          return after.enabled
            ? translate("activityLog.verbs.setting.recurringEnable")
            : translate("activityLog.verbs.setting.recurringDisable");
        }
      }
      return translate("activityLog.verbs.setting.recurringUpdate");
    }
  }
}

/** 「修改了记录」「删除了 12 笔记录」「合并了商家」等动作文案。 */
export function getActivityVerb(activity: LedgerActivity) {
  if (activity.undoOf) return translate("activityLog.verbs.undo");
  const shape = getActivityShape(activity);
  if (shape.kind === "settings")
    return settingVerb(shape.target, activity.actorUserId);
  if (shape.kind === "merge")
    return translate("activityLog.verbs.entity.merge", {
      label: translate(`activityLog.targetLabels.${shape.entityType}`),
    });
  if (shape.kind === "move") return translate("activityLog.verbs.entity.move");
  if (shape.kind === "entities") {
    const label = translate(`activityLog.targetLabels.${shape.entityType}`);
    const changes = new Set(shape.targets.map((target) => target.change));
    const [change] = changes;
    if (shape.targets.length === 1 || changes.size !== 1) {
      return translate(`activityLog.verbs.entity.${shape.targets[0].change}`, {
        label,
      });
    }
    return translate("activityLog.verbs.entity.many", {
      verb: translate(`activityLog.entityChangeVerbs.${change}`),
      count: String(shape.targets.length),
      label,
    });
  }
  const changes = new Set(activity.targets.map((target) => target.change));
  if (activity.targetCount === 1)
    return translate(`activityLog.verbs.${activity.targets[0].change}`);
  if (changes.size === 1) {
    const [change] = changes;
    if (change === "create")
      return translate("activityLog.verbs.batchCreate", {
        count: String(activity.targetCount),
      });
    if (change === "update")
      return translate("activityLog.verbs.batchUpdate", {
        count: String(activity.targetCount),
      });
    if (change === "delete")
      return translate("activityLog.verbs.batchDelete", {
        count: String(activity.targetCount),
      });
  }
  return translate("activityLog.verbs.batch", {
    count: String(activity.targetCount),
  });
}

/** 撤回确认弹窗标题里的「修改」「删除」「合并」等。 */
export function getActivityUndoLabel(activity: LedgerActivity) {
  const shape = getActivityShape(activity);
  if (shape.kind === "settings")
    return translate("activityLog.undoActionLabels.update");
  if (shape.kind === "merge")
    return translate("activityLog.undoActionLabels.merge");
  if (shape.kind === "move")
    return translate("activityLog.undoActionLabels.move");
  if (shape.kind === "entities") {
    return shape.targets.length > 1
      ? translate("activityLog.undoActionLabels.batch")
      : translate(`activityLog.undoActionLabels.${shape.targets[0].change}`);
  }
  return activity.targetCount === 1
    ? translate(`activityLog.undoActionLabels.${activity.targets[0].change}`)
    : translate("activityLog.undoActionLabels.batch");
}

/** 撤回会不会动到记录（决定确认弹窗是否提醒余额变化）。 */
export function activityTouchesRecords(activity: LedgerActivity) {
  return activity.targets.some(isRecordTarget);
}

function summaryTitle(summary: ActivityRecordSummary, names: ActivityLogNames) {
  if (summary.type === "normal") {
    return (
      (summary.merchantId ? names.merchants[summary.merchantId] : null) ??
      translate("activityLog.recordTypes.noMerchant")
    );
  }
  return translate(`activityLog.recordTypes.${summary.type}`);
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

function settingTargetText(
  target: ActivitySettingTarget,
  names: ActivityLogNames,
) {
  const name = entityName(target);
  if (target.targetType === "import") {
    const summary = target.after ?? target.before;
    return summary
      ? `${name} · ${importCountsText(summary.successCount ?? 0, summary.failureCount ?? 0)}`
      : name;
  }
  if (target.targetType === "ledger" || target.targetType === "recurring") {
    const before = target.before?.name;
    const after = target.after?.name;
    const rows =
      target.beforeSnapshot && target.afterSnapshot
        ? buildSettingDiffRows(
            target.beforeSnapshot,
            target.afterSnapshot,
            names,
          )
        : [];
    const others = rows.filter(
      (row) =>
        row.label !== translate("activityLog.diffLabels.name") &&
        row.label !== translate("activityLog.diffLabels.enabled"),
    );
    if (others.length > 0) {
      return others
        .map((row) =>
          translate("activityLog.settingChangeText", {
            label: row.label,
            before: row.before,
            after: row.after,
          }),
        )
        .join("、");
    }
    return before && after && before !== after ? `${before} → ${after}` : name;
  }
  if (target.targetType === "member" && target.change === "update") {
    return `${name} · ${roleLabel(target.before?.role)} → ${roleLabel(target.after?.role)}`;
  }
  if (target.targetType === "invite") {
    return `${name} · ${roleLabel((target.after ?? target.before)?.role)}`;
  }
  return name;
}

/** 列表第二行：「全家 · ¥1,280 → ¥1,580」「12 笔记录」「全家 → 7-Eleven · 12 笔记录」。 */
export function getActivityTargetText(
  activity: LedgerActivity,
  names: ActivityLogNames,
) {
  const shape = getActivityShape(activity);
  if (shape.kind === "settings") return settingTargetText(shape.target, names);
  if (shape.kind === "merge") {
    const from = shape.removed.before?.name ?? entityName(shape.removed);
    const to = shape.kept ? entityName(shape.kept) : null;
    const text = to ? `${from} → ${to}` : from;
    return shape.recordCount > 0
      ? `${text} · ${translate("activityLog.recordCount", { count: String(shape.recordCount) })}`
      : text;
  }
  if (shape.kind === "move") {
    const parent = (id: string | null) =>
      (id ? names.categories[id] : null) ?? translate("activityLog.emptyValue");
    return `${entityName(shape.target)} · ${parent(
      shape.target.before?.parentId ?? null,
    )} → ${parent(shape.target.after?.parentId ?? null)}`;
  }
  if (shape.kind === "entities") {
    if (shape.targets.length === 1) {
      const [target] = shape.targets;
      const before = target.before?.name;
      const after = target.after?.name;
      return target.change === "update" && before && after && before !== after
        ? `${before} → ${after}`
        : entityName(target);
    }
    return shape.targets.map(entityName).join("、");
  }
  if (activity.targetCount !== 1)
    return translate("activityLog.recordCount", {
      count: String(activity.targetCount),
    });
  const target = shape.targets[0];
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
    (target) =>
      target.undoStatus !== "expired" &&
      target.undoStatus !== "done" &&
      target.undoStatus !== "unsupported",
  );
  return blocked ? { kind: "blocked", target: blocked } : { kind: "none" };
}

/** 不能撤回的原因（一句话）。 */
export function getActivityBlockedReason(target: ActivityTarget) {
  const entity = !isRecordTarget(target);
  switch (target.undoStatus) {
    case "changed":
      return entity
        ? translate("activityLog.undoUnavailable.entityChanged")
        : translate("activityLog.undoUnavailable.changed");
    case "linked":
      return translate("activityLog.undoUnavailable.linked");
    case "forbidden":
      return entity
        ? translate("activityLog.undoUnavailable.entityForbidden")
        : translate("activityLog.undoUnavailable.forbidden");
    case "expired":
      return translate("activityLog.undoUnavailable.expired");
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
  return translate("dateTime.monthDayTime", {
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
  });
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
  const value = (text: string | null | undefined) =>
    text || translate("activityLog.emptyValue");
  const rows: ActivityDiffRow[] = [
    {
      after: formatAmount(snapshotAmount(after), currency(after)),
      before: formatAmount(snapshotAmount(before), currency(before)),
      label: translate("activityLog.diffLabels.amount"),
    },
    {
      after: value(after.merchantId ? names.merchants[after.merchantId] : null),
      before: value(
        before.merchantId ? names.merchants[before.merchantId] : null,
      ),
      label: translate("activityLog.diffLabels.merchant"),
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
      label: translate("activityLog.diffLabels.category"),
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
      label: translate("activityLog.diffLabels.account"),
    },
    {
      after: formatDate(after.transactionAt),
      before: formatDate(before.transactionAt),
      label: translate("activityLog.diffLabels.date"),
    },
    {
      after: value(after.note),
      before: value(before.note),
      label: translate("activityLog.diffLabels.note"),
    },
    {
      after: translate("activityLog.photoCount", {
        count: String(after.attachments.length),
      }),
      before: translate("activityLog.photoCount", {
        count: String(before.attachments.length),
      }),
      label: translate("activityLog.diffLabels.photos"),
    },
  ];
  return rows.filter((row) => row.before !== row.after);
}

const accountTypeLabels: Record<string, string> = Object.fromEntries(
  accountTypeOptions.map((option) => [option.value, option.label]),
);

/** 商家 / 分类 / 账户修改详情的「改前 → 改后」，只列有变化的项目。 */
export function buildEntityDiffRows(
  before: ActivityEntitySnapshot,
  after: ActivityEntitySnapshot,
  names: ActivityLogNames,
): ActivityDiffRow[] {
  const value = (text: string | number | null | undefined) =>
    text === null || text === undefined || text === ""
      ? translate("activityLog.emptyValue")
      : String(text);
  const day = (dayOfMonth: number | null | undefined) =>
    dayOfMonth
      ? translate("activityLog.dayOfMonth", { day: String(dayOfMonth) })
      : translate("activityLog.emptyValue");
  const aliases = (snapshot: ActivityEntitySnapshot) =>
    value(snapshot.aliases?.map((alias) => alias.alias).join("、"));
  const parent = (id: string | null | undefined) =>
    value(id ? names.categories[id] : null);
  const flow = (type: string | undefined) =>
    value(
      type === "expense" || type === "income"
        ? translate(`transaction.flowLabels.${type}`)
        : type,
    );
  const accountType = (type: string | undefined) =>
    value(type ? (accountTypeLabels[type] ?? type) : null);
  const creditLimit = (snapshot: ActivityEntitySnapshot) =>
    snapshot.creditLimit === null || snapshot.creditLimit === undefined
      ? translate("activityLog.emptyValue")
      : formatAmount(snapshot.creditLimit, snapshot.currency ?? "JPY");
  const holders = (snapshot: ActivityEntitySnapshot) =>
    translate("activityLog.holderCount", {
      count: String(snapshot.holders?.length ?? 0),
    });

  const rows: (ActivityDiffRow & { present: boolean })[] = [
    {
      after: value(after.name),
      before: value(before.name),
      label: translate("activityLog.diffLabels.name"),
      present: true,
    },
    {
      after: aliases(after),
      before: aliases(before),
      label: translate("activityLog.diffLabels.aliases"),
      present: after.aliases !== undefined,
    },
    {
      after: parent(after.parentId),
      before: parent(before.parentId),
      label: translate("activityLog.diffLabels.parent"),
      present: after.parentId !== undefined,
    },
    {
      after: flow(after.type),
      before: flow(before.type),
      label: translate("activityLog.diffLabels.flow"),
      present: after.parentId !== undefined,
    },
    {
      after: accountType(after.type),
      before: accountType(before.type),
      label: translate("activityLog.diffLabels.accountType"),
      present: after.currency !== undefined,
    },
    {
      after: value(after.currency),
      before: value(before.currency),
      label: translate("activityLog.diffLabels.currency"),
      present: after.currency !== undefined,
    },
    {
      after: day(after.closingDay),
      before: day(before.closingDay),
      label: translate("activityLog.diffLabels.closingDay"),
      present: after.closingDay !== undefined,
    },
    {
      after: day(after.paymentDueDay),
      before: day(before.paymentDueDay),
      label: translate("activityLog.diffLabels.paymentDueDay"),
      present: after.paymentDueDay !== undefined,
    },
    {
      after: creditLimit(after),
      before: creditLimit(before),
      label: translate("activityLog.diffLabels.creditLimit"),
      present: after.creditLimit !== undefined,
    },
    {
      after: holders(after),
      before: holders(before),
      label: translate("activityLog.diffLabels.holders"),
      present: after.holders !== undefined,
    },
    {
      after: value(after.note),
      before: value(before.note),
      label: translate("activityLog.diffLabels.note"),
      present: after.note !== undefined,
    },
    {
      after: value(after.websiteUrl),
      before: value(before.websiteUrl),
      label: translate("activityLog.diffLabels.website"),
      present: after.websiteUrl !== undefined,
    },
  ];
  return rows
    .filter((row) => row.present && row.before !== row.after)
    .map(({ after: next, before: previous, label }) => ({
      after: next,
      before: previous,
      label,
    }));
}

function recurringContentText(
  content: ActivityRecurringContent,
  names: ActivityLogNames,
) {
  const account = (id: string | null) =>
    (id ? names.accounts[id]?.name : null) ??
    translate("activityLog.emptyValue");
  const title =
    content.type === "transfer"
      ? `${account(content.accountId)} → ${account(content.targetAccountId)}`
      : ((content.merchantId ? names.merchants[content.merchantId] : null) ??
        translate("recurring.noMerchant"));
  if (content.amount === null) return title;
  const currency =
    (content.accountId ? names.accounts[content.accountId]?.currency : null) ??
    "JPY";
  return `${title} · ${formatAmount(content.amount, currency)}`;
}

/** 定期记账的日期规则、结束、记什么、分类、备注（旧格式的摘要值不显示）。 */
function recurringDiffRows(
  before: ActivitySettingSnapshot,
  after: ActivitySettingSnapshot,
  names: ActivityLogNames,
): (ActivityDiffRow & { present: boolean })[] {
  const value = (text: string | null | undefined) =>
    text || translate("activityLog.emptyValue");
  const month = (date: string | null | undefined) =>
    date ? formatYearMonth(date) : translate("recurring.noEnd");
  const rows: (ActivityDiffRow & { present: boolean })[] = [
    {
      after: recurringLabel(
        {
          monthly: translate("recurring.frequencies.monthly"),
          weekly: translate("recurring.frequencies.weekly"),
          yearly: translate("recurring.frequencies.yearly"),
        },
        after.frequency,
      ),
      before: recurringLabel(
        {
          monthly: translate("recurring.frequencies.monthly"),
          weekly: translate("recurring.frequencies.weekly"),
          yearly: translate("recurring.frequencies.yearly"),
        },
        before.frequency,
      ),
      label: translate("activityLog.diffLabels.frequency"),
      present: after.frequency !== undefined,
    },
  ];
  const schedules = [before.schedule, after.schedule];
  if (schedules.every((item) => typeof item === "object" && item)) {
    const [previous, next] = schedules as ActivityRecurringSchedule[];
    rows.push(
      {
        after: formatSchedule(next),
        before: formatSchedule(previous),
        label: translate("activityLog.diffLabels.schedule"),
        present: true,
      },
      {
        after: translate(`recurring.holidayCountries.${next.holidayCountry}`),
        before: translate(
          `recurring.holidayCountries.${previous.holidayCountry}`,
        ),
        label: translate("activityLog.diffLabels.holidayCountry"),
        present: true,
      },
      {
        after: month(next.startDate),
        before: month(previous.startDate),
        label: translate("activityLog.diffLabels.startDate"),
        present: true,
      },
    );
  }
  rows.push({
    after: month(after.endDate),
    before: month(before.endDate),
    label: translate("activityLog.diffLabels.endDate"),
    present: after.endDate !== undefined,
  });
  const contents = [before.content, after.content];
  if (contents.every((item) => typeof item === "object" && item)) {
    const [previous, next] = contents as ActivityRecurringContent[];
    const categories = (content: ActivityRecurringContent) =>
      value(
        content.categoryIds
          .map((id) => names.categories[id])
          .filter(Boolean)
          .join("、"),
      );
    rows.push(
      {
        after: recurringContentText(next, names),
        before: recurringContentText(previous, names),
        label: translate("activityLog.diffLabels.content"),
        present: true,
      },
      {
        after: categories(next),
        before: categories(previous),
        label: translate("activityLog.diffLabels.category"),
        present: next.type !== "transfer" || previous.type !== "transfer",
      },
      {
        after: value(next.note),
        before: value(previous.note),
        label: translate("activityLog.diffLabels.note"),
        present: true,
      },
    );
  }
  return rows;
}

/** 账本设置、成员角色修改详情的「改前 → 改后」，只列有变化的项目。 */
export function buildSettingDiffRows(
  before: ActivitySettingSnapshot,
  after: ActivitySettingSnapshot,
  names: ActivityLogNames,
): ActivityDiffRow[] {
  const value = (text: string | null | undefined) =>
    text || translate("activityLog.emptyValue");
  const toggle = (enabled: boolean | undefined) =>
    enabled
      ? translate("activityLog.switchValues.on")
      : translate("activityLog.switchValues.off");
  const rows: (ActivityDiffRow & { present: boolean })[] = [
    {
      after: value(after.name),
      before: value(before.name),
      label: translate("activityLog.diffLabels.name"),
      present:
        after.baseCurrency !== undefined || after.dueAction !== undefined,
    },
    {
      after: value(after.baseCurrency),
      before: value(before.baseCurrency),
      label: translate("activityLog.diffLabels.baseCurrency"),
      present: after.baseCurrency !== undefined,
    },
    {
      after: toggle(after.specialStatusEnabled),
      before: toggle(before.specialStatusEnabled),
      label: translate("activityLog.diffLabels.specialStatus"),
      present: after.specialStatusEnabled !== undefined,
    },
    {
      after: toggle(after.multiAccountPaymentEnabled),
      before: toggle(before.multiAccountPaymentEnabled),
      label: translate("activityLog.diffLabels.multiAccountPayment"),
      present: after.multiAccountPaymentEnabled !== undefined,
    },
    {
      after: roleLabel(after.role),
      before: roleLabel(before.role),
      label: translate("activityLog.diffLabels.role"),
      present: after.role !== undefined && after.status !== undefined,
    },
    {
      after: toggle(after.enabled),
      before: toggle(before.enabled),
      label: translate("activityLog.diffLabels.enabled"),
      present: after.enabled !== undefined,
    },
    {
      after: recurringLabel(
        {
          monthly: translate("recurring.frequencies.monthly"),
          weekly: translate("recurring.frequencies.weekly"),
          yearly: translate("recurring.frequencies.yearly"),
        },
        after.frequency,
      ),
      before: recurringLabel(
        {
          monthly: translate("recurring.frequencies.monthly"),
          weekly: translate("recurring.frequencies.weekly"),
          yearly: translate("recurring.frequencies.yearly"),
        },
        before.frequency,
      ),
      label: translate("activityLog.diffLabels.frequency"),
      present: after.frequency !== undefined,
    },
    {
      after: recurringLabel(
        {
          auto: translate("recurring.dueActions.auto"),
          remind: translate("recurring.dueActions.remind"),
        },
        after.dueAction,
      ),
      before: recurringLabel(
        {
          auto: translate("recurring.dueActions.auto"),
          remind: translate("recurring.dueActions.remind"),
        },
        before.dueAction,
      ),
      label: translate("activityLog.diffLabels.dueAction"),
      present: after.dueAction !== undefined,
    },
    {
      after: value(after.autoTime),
      before: value(before.autoTime),
      label: translate("activityLog.diffLabels.autoTime"),
      present: after.autoTime !== undefined,
    },
    ...recurringDiffRows(before, after, names),
  ];
  return rows
    .filter((row) => row.present && row.before !== row.after)
    .map(({ after: next, before: previous, label }) => ({
      after: next,
      before: previous,
      label,
    }));
}

/** 单个对象修改的「改前 → 改后」（记录或商家等）。 */
export function buildTargetDiffRows(
  target: ActivityTarget,
  names: ActivityLogNames,
): ActivityDiffRow[] {
  if (target.change !== "update") return [];
  if (isRecordTarget(target)) {
    return target.beforeSnapshot && target.afterSnapshot
      ? buildActivityDiffRows(
          target.beforeSnapshot,
          target.afterSnapshot,
          names,
        )
      : [];
  }
  if (isSettingTarget(target)) {
    return target.beforeSnapshot && target.afterSnapshot
      ? buildSettingDiffRows(target.beforeSnapshot, target.afterSnapshot, names)
      : [];
  }
  return target.beforeSnapshot && target.afterSnapshot
    ? buildEntityDiffRows(target.beforeSnapshot, target.afterSnapshot, names)
    : [];
}

function importCountsText(success: number, failure: number) {
  return failure > 0
    ? translate("activityLog.importCountsWithFailure", {
        success: String(success),
        failure: String(failure),
      })
    : translate("activityLog.importCounts", { success: String(success) });
}
