import type {
  ActivityDayCount,
  ActivityLogNames,
  ActivityLogPage,
  ActivityMember,
  ActivityEntitySnapshot,
  ActivityEntityTarget,
  ActivityRecordSnapshot,
  ActivityRecordTarget,
  ActivitySettingTarget,
  LedgerActivity,
} from "internal/activityLog";
import type { ActivityActor } from "utils/activityLogDisplay";

/** 操作记录（#1324）测试与 Story 共用的数据。基准时间 2026-12-23 12:00（东京）。 */
export const activityLogNow = new Date("2026-12-23T03:00:00.000Z");

export const activityMembers: Record<string, ActivityMember> = {
  "user-a": { avatarUrl: null, color: "sky", name: "鄧", userId: "user-a" },
  "user-b": {
    avatarUrl: null,
    color: "sakura",
    name: "小美",
    userId: "user-b",
  },
};

/** 操作记录行 / 详情里显示的操作人（默认是鄧亲手操作）。 */
export function activityActor(viaAi = false): ActivityActor {
  return { ...activityMembers["user-a"], viaAi };
}

export const activityNames: ActivityLogNames = {
  accounts: {
    "account-cash": { currency: "JPY", name: "现金" },
    "account-card": { currency: "JPY", name: "信用卡" },
  },
  categories: {
    "category-food": "餐饮",
    "category-daily": "日用品",
    "category-life": "生活",
    "category-eat": "饮食",
  },
  merchants: { "merchant-family": "全家", "merchant-uniqlo": "优衣库" },
};

export function activitySnapshot(
  overrides: Partial<ActivityRecordSnapshot> = {},
): ActivityRecordSnapshot {
  return {
    attachments: [],
    items: [
      {
        accountId: null,
        amount: 1280,
        balanceDelta: null,
        categoryId: "category-food",
        id: "item-1",
      },
    ],
    merchantId: "merchant-family",
    note: null,
    payments: [{ accountId: "account-cash", amount: 1280 }],
    status: "active",
    transactionAt: "2026-12-22T23:12:00.000Z",
    type: "normal",
    ...overrides,
  };
}

export function activityTarget(
  overrides: Partial<ActivityRecordTarget> = {},
): ActivityRecordTarget {
  const summary = {
    accountId: "account-cash",
    amount: 1280,
    merchantId: "merchant-family",
    transactionAt: "2026-12-22T23:12:00.000Z",
    type: "normal" as const,
  };
  return {
    after: summary,
    afterSnapshot: null,
    before: null,
    beforeSnapshot: null,
    change: "create",
    targetId: "record-1",
    targetType: "transaction_record",
    undoStatus: "ok",
    ...overrides,
  };
}

/** 鄧把全家 ¥1,280 改成 ¥1,580，并换成信用卡。 */
export const updateTarget = activityTarget({
  after: {
    accountId: "account-card",
    amount: 1580,
    merchantId: "merchant-family",
    transactionAt: "2026-12-22T23:12:00.000Z",
    type: "normal",
  },
  afterSnapshot: activitySnapshot({
    items: [
      {
        accountId: null,
        amount: 1580,
        balanceDelta: null,
        categoryId: "category-food",
        id: "item-2",
      },
    ],
    payments: [{ accountId: "account-card", amount: 1580 }],
  }),
  before: {
    accountId: "account-cash",
    amount: 1280,
    merchantId: "merchant-family",
    transactionAt: "2026-12-22T23:12:00.000Z",
    type: "normal",
  },
  beforeSnapshot: activitySnapshot(),
  change: "update",
});

export function ledgerActivity(
  overrides: Partial<LedgerActivity> = {},
): LedgerActivity {
  const targets = overrides.targets ?? [activityTarget()];
  return {
    actorUserId: "user-a",
    createdAt: "2026-12-23T02:40:00.000Z",
    id: "activity-1",
    recurringAuto: false,
    viaApiToken: false,
    targetCount: targets.length,
    targets,
    undoOf: null,
    undoneAt: null,
    undoneBy: null,
    ...overrides,
  };
}

export const activityLogPageFixture: ActivityLogPage = {
  activities: [
    ledgerActivity({ id: "activity-update", targets: [updateTarget] }),
    ledgerActivity({
      actorUserId: "user-b",
      createdAt: "2026-12-23T01:10:00.000Z",
      id: "activity-batch",
      targets: [
        activityTarget({ change: "delete", targetId: "record-2" }),
        activityTarget({
          after: {
            accountId: "account-card",
            amount: 3990,
            merchantId: "merchant-uniqlo",
            transactionAt: "2026-12-21T05:00:00.000Z",
            type: "normal",
          },
          change: "delete",
          targetId: "record-3",
          undoStatus: "changed",
        }),
      ],
    }),
    ledgerActivity({
      createdAt: "2026-12-22T12:30:00.000Z",
      id: "activity-undone",
      undoneAt: "2026-12-22T12:31:00.000Z",
      undoneBy: "user-a",
    }),
    ledgerActivity({
      actorUserId: "user-b",
      createdAt: "2026-12-20T09:00:00.000Z",
      id: "activity-changed",
      targets: [
        activityTarget({
          change: "update",
          targetId: "record-4",
          undoStatus: "changed",
        }),
      ],
    }),
  ],
  members: activityMembers,
  names: activityNames,
  nextCursor: null,
};

/** 与 activityLogPageFixture 对应的每天条数（东京时间），另有上个月的一天。 */
export const activityDayCountsFixture: ActivityDayCount[] = [
  { count: 2, day: "2026-12-23" },
  { count: 1, day: "2026-12-22" },
  { count: 1, day: "2026-12-20" },
  { count: 3, day: "2026-11-30" },
];

/** 默认展开的今天（2026-12-23）那一页。 */
export const activityTodayPageFixture: ActivityLogPage = {
  ...activityLogPageFixture,
  activities: activityLogPageFixture.activities.slice(0, 2),
};

/** 只有一条操作时的条数与那一天的一页（Story 与测试里换掉今天的内容）。 */
export function singleActivityDay(activity: LedgerActivity): {
  dayCounts: ActivityDayCount[];
  page: ActivityLogPage;
} {
  return {
    dayCounts: [{ count: 1, day: "2026-12-23" }],
    page: { ...activityLogPageFixture, activities: [activity] },
  };
}

export function entitySnapshot(
  overrides: Partial<ActivityEntitySnapshot> = {},
): ActivityEntitySnapshot {
  return {
    aliases: [],
    archived: false,
    name: "全家",
    note: null,
    tagIds: [],
    websiteUrl: null,
    ...overrides,
  };
}

/** 商家改名：FamilyMart → 全家。 */
export function entityTarget(
  overrides: Partial<ActivityEntityTarget> = {},
): ActivityEntityTarget {
  return {
    after: { archived: false, kind: null, name: "全家", parentId: null },
    afterSnapshot: entitySnapshot(),
    before: { archived: false, kind: null, name: "FamilyMart", parentId: null },
    beforeSnapshot: entitySnapshot({ name: "FamilyMart" }),
    change: "update",
    targetId: "merchant-family",
    targetType: "merchant",
    undoStatus: "ok",
    ...overrides,
  };
}

/** 鄧把「全家」合并到「7-Eleven」，影响 2 笔记录。 */
export const merchantMergeActivity = ledgerActivity({
  id: "activity-merge",
  targetCount: 4,
  targets: [
    entityTarget({
      after: { archived: true, kind: null, name: "全家", parentId: null },
      afterSnapshot: entitySnapshot({ archived: true }),
      before: { archived: false, kind: null, name: "全家", parentId: null },
      beforeSnapshot: entitySnapshot(),
      change: "delete",
    }),
    entityTarget({
      after: { archived: false, kind: null, name: "7-Eleven", parentId: null },
      afterSnapshot: entitySnapshot({
        aliases: [{ alias: "全家", id: "alias-1", preferred: false }],
        name: "7-Eleven",
      }),
      before: { archived: false, kind: null, name: "7-Eleven", parentId: null },
      beforeSnapshot: entitySnapshot({ name: "7-Eleven" }),
      targetId: "merchant-seven",
    }),
    activityTarget({ change: "update", targetId: "record-m1" }),
    activityTarget({ change: "update", targetId: "record-m2" }),
  ],
});

/** 账本设置 / 成员 / 邀请 / 导入（只记录）：默认是账本改名「家庭账本」→「我们的账本」。 */
export function settingTarget(
  overrides: Partial<ActivitySettingTarget> = {},
): ActivitySettingTarget {
  const ledgerSnapshot = {
    baseCurrency: "JPY",
    multiAccountPaymentEnabled: false,
    specialStatusEnabled: false,
  };
  return {
    after: {
      failureCount: null,
      name: "我们的账本",
      role: null,
      successCount: null,
    },
    afterSnapshot: { ...ledgerSnapshot, name: "我们的账本" },
    before: {
      failureCount: null,
      name: "家庭账本",
      role: null,
      successCount: null,
    },
    beforeSnapshot: { ...ledgerSnapshot, name: "家庭账本" },
    change: "update",
    targetId: "ledger-1",
    targetType: "ledger",
    undoStatus: "unsupported",
    ...overrides,
  };
}

/** 鄧导入了「随手记.xlsx」：成功 120 笔、失败 3 笔。 */
export const importActivity = ledgerActivity({
  id: "activity-import",
  targets: [
    settingTarget({
      after: {
        failureCount: 3,
        name: "随手记.xlsx",
        role: null,
        successCount: 120,
      },
      afterSnapshot: null,
      before: null,
      beforeSnapshot: null,
      change: "create",
      targetId: "import-1",
      targetType: "import",
    }),
  ],
});
