import { listPageSize } from "config/listPaging";
import {
  isRecordTarget,
  isSettingTarget,
  type ActivityDayCount,
  type ActivityLogCursor,
  type ActivityLogPage,
  type ActivityFilterType,
  type ActivityUndoResult,
  type LedgerActivity,
} from "internal/activityLog/entity/activityLog";
import type { ActivityLogRepository } from "internal/activityLog/repository/activityLogRepository";

/** 一页的条数。 */
export const activityLogPageSize = listPageSize;

export type ActivityLogService = {
  listActivities(input: {
    actorUserId: string | null;
    before: ActivityLogCursor | null;
    /** 只读这一天（东京时间，YYYY-MM-DD）。 */
    day?: string | null;
    targetType?: ActivityFilterType | null;
  }): Promise<ActivityLogPage>;
  listDayCounts(input: {
    actorUserId: string | null;
    targetType?: ActivityFilterType | null;
  }): Promise<ActivityDayCount[]>;
  undo(activityId: string): Promise<ActivityUndoResult>;
};

type ActivityLogServiceDependencies = {
  ledgerId: string;
  repository: ActivityLogRepository;
};

/** 记录上引用的商家、分类、账户与操作人，一次查出名称。 */
export function collectActivityReferences(activities: LedgerActivity[]) {
  const accountIds = new Set<string>();
  const categoryIds = new Set<string>();
  const merchantIds = new Set<string>();
  const userIds = new Set<string>();
  for (const activity of activities) {
    if (activity.actorUserId) userIds.add(activity.actorUserId);
    if (activity.undoneBy) userIds.add(activity.undoneBy);
    for (const target of activity.targets) {
      if (isSettingTarget(target)) {
        // 定期记账「记什么」里的商家、账户、分类名称。
        for (const snapshot of [target.beforeSnapshot, target.afterSnapshot]) {
          const content = snapshot?.content;
          if (!content || typeof content !== "object") continue;
          if (content.merchantId) merchantIds.add(content.merchantId);
          if (content.accountId) accountIds.add(content.accountId);
          if (content.targetAccountId) accountIds.add(content.targetAccountId);
          for (const id of content.categoryIds) categoryIds.add(id);
        }
        continue;
      }
      if (!isRecordTarget(target)) {
        // 分类的大分类名称。
        for (const summary of [target.before, target.after]) {
          if (summary?.parentId) categoryIds.add(summary.parentId);
        }
        continue;
      }
      for (const summary of [target.before, target.after]) {
        if (summary?.merchantId) merchantIds.add(summary.merchantId);
        if (summary?.accountId) accountIds.add(summary.accountId);
      }
      for (const snapshot of [target.beforeSnapshot, target.afterSnapshot]) {
        if (!snapshot) continue;
        if (snapshot.merchantId) merchantIds.add(snapshot.merchantId);
        snapshot.items.forEach((item) => {
          if (item.categoryId) categoryIds.add(item.categoryId);
          if (item.accountId) accountIds.add(item.accountId);
        });
        snapshot.payments.forEach((payment) =>
          accountIds.add(payment.accountId),
        );
      }
    }
  }
  return {
    accountIds: [...accountIds],
    categoryIds: [...categoryIds],
    merchantIds: [...merchantIds],
    userIds: [...userIds],
  };
}

/** 只新增了记录（还没被别人改过）的操作：可能是定期记账自动记下的。 */
function createdRecordIds(activity: LedgerActivity) {
  return activity.targets.every(
    (target) => isRecordTarget(target) && target.change === "create",
  )
    ? activity.targets.map((target) => target.targetId)
    : [];
}

async function markRecurringAuto(
  activities: LedgerActivity[],
  repository: ActivityLogRepository,
) {
  const autoIds = new Set(
    await repository.findRecurringAutoRecordIds(
      activities.flatMap(createdRecordIds),
    ),
  );
  if (autoIds.size === 0) return activities;
  return activities.map((activity) => {
    const ids = createdRecordIds(activity);
    return ids.length > 0 && ids.every((id) => autoIds.has(id))
      ? { ...activity, recurringAuto: true }
      : activity;
  });
}

async function markViaApiToken(
  activities: LedgerActivity[],
  repository: ActivityLogRepository,
) {
  const apiIds = new Set(
    await repository.findApiTokenActivityIds(
      activities.map((activity) => activity.id),
    ),
  );
  if (apiIds.size === 0) return activities;
  return activities.map((activity) =>
    apiIds.has(activity.id) ? { ...activity, viaApiToken: true } : activity,
  );
}

export function createActivityLogService({
  ledgerId,
  repository,
}: ActivityLogServiceDependencies): ActivityLogService {
  return {
    async listActivities({
      actorUserId,
      before,
      day = null,
      targetType = null,
    }) {
      const [loaded, memberUserIds] = await Promise.all([
        repository.loadPage({
          actorUserId,
          before,
          day,
          ledgerId,
          limit: activityLogPageSize,
          targetType,
        }),
        repository.listMemberUserIds(ledgerId),
      ]);
      const activities = await markViaApiToken(
        await markRecurringAuto(loaded, repository),
        repository,
      );
      const { userIds, ...nameIds } = collectActivityReferences(activities);
      const [members, names] = await Promise.all([
        repository.findMembers(ledgerId, [...memberUserIds, ...userIds]),
        repository.findNames(nameIds),
      ]);
      const last = activities.at(-1);
      return {
        activities,
        members: Object.fromEntries(
          members.map((member) => [member.userId, member]),
        ),
        names,
        nextCursor:
          last && activities.length === activityLogPageSize
            ? { createdAt: last.createdAt, id: last.id }
            : null,
      };
    },

    listDayCounts({ actorUserId, targetType = null }) {
      return repository.loadDayCounts({ actorUserId, ledgerId, targetType });
    },

    undo(activityId) {
      return repository.undo(activityId);
    },
  };
}
