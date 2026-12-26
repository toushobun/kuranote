import { describe, expect, it, vi } from "vitest";

import type { ActivityLogRepository } from "internal/activityLog/repository/activityLogRepository";
import {
  activityMembers,
  activityNames,
  activityTarget,
  ledgerActivity,
  updateTarget,
} from "test/activityLogFixtures";

import {
  activityLogPageSize,
  collectActivityReferences,
  createActivityLogService,
} from "./activityLogService";

function createRepository(
  overrides: Partial<ActivityLogRepository> = {},
): ActivityLogRepository {
  return {
    findMembers: vi.fn().mockResolvedValue(Object.values(activityMembers)),
    findRecurringAutoRecordIds: vi.fn().mockResolvedValue([]),
    findApiTokenActivityIds: vi.fn().mockResolvedValue([]),
    findNames: vi.fn().mockResolvedValue(activityNames),
    listMemberUserIds: vi.fn().mockResolvedValue(["user-a"]),
    loadDayCounts: vi.fn().mockResolvedValue([]),
    loadPage: vi.fn().mockResolvedValue([]),
    undo: vi.fn().mockResolvedValue({ skipped: 0, undone: 1 }),
    ...overrides,
  };
}

describe("collectActivityReferences", () => {
  it("从摘要和快照里收集商家、分类、账户与操作人", () => {
    expect(
      collectActivityReferences([
        ledgerActivity({
          targets: [updateTarget],
          undoneBy: "user-b",
        }),
      ]),
    ).toEqual({
      accountIds: ["account-cash", "account-card"],
      categoryIds: ["category-food"],
      merchantIds: ["merchant-family"],
      userIds: ["user-a", "user-b"],
    });
  });
});

describe("activityLogService", () => {
  it("读取一页并附上成员（含已离开的操作人）与名称", async () => {
    const activity = ledgerActivity({ actorUserId: "user-b" });
    const repository = createRepository({
      loadPage: vi.fn().mockResolvedValue([activity]),
    });
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository,
    });

    const page = await service.listActivities({
      actorUserId: null,
      before: null,
    });

    expect(repository.loadPage).toHaveBeenCalledWith({
      actorUserId: null,
      before: null,
      day: null,
      ledgerId: "ledger-1",
      limit: activityLogPageSize,
      targetType: null,
    });
    expect(repository.findMembers).toHaveBeenCalledWith("ledger-1", [
      "user-a",
      "user-b",
    ]);
    expect(page.members["user-b"]?.name).toBe("小美");
    expect(page.names).toBe(activityNames);
    expect(page.nextCursor).toBeNull();
  });

  it("一页读满时给出下一页的位置", async () => {
    const activities = Array.from({ length: activityLogPageSize }, (_, index) =>
      ledgerActivity({
        createdAt: `2026-12-23T00:${String(index).padStart(2, "0")}:00.000Z`,
        id: `activity-${index}`,
      }),
    );
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository: createRepository({
        loadPage: vi.fn().mockResolvedValue(activities),
      }),
    });

    const page = await service.listActivities({
      actorUserId: "user-a",
      before: null,
    });

    expect(page.nextCursor).toEqual({
      createdAt: activities.at(-1)!.createdAt,
      id: activities.at(-1)!.id,
    });
  });

  it("定期记账自动记下的新增标成 recurringAuto，之后的修改不算", async () => {
    const created = ledgerActivity({
      id: "activity-auto",
      targets: [activityTarget({ change: "create", targetId: "record-auto" })],
    });
    const edited = ledgerActivity({
      id: "activity-edit",
      targets: [activityTarget({ change: "update", targetId: "record-auto" })],
    });
    const repository = createRepository({
      findRecurringAutoRecordIds: vi.fn().mockResolvedValue(["record-auto"]),
      loadPage: vi.fn().mockResolvedValue([created, edited]),
    });
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository,
    });

    const page = await service.listActivities({
      actorUserId: null,
      before: null,
    });

    expect(repository.findRecurringAutoRecordIds).toHaveBeenCalledWith([
      "record-auto",
    ]);
    expect(page.activities.map((activity) => activity.recurringAuto)).toEqual([
      true,
      false,
    ]);
  });

  it("经 API 令牌写入的操作标成 viaApiToken", async () => {
    const viaApi = ledgerActivity({ id: "activity-api" });
    const viaWeb = ledgerActivity({ id: "activity-web" });
    const repository = createRepository({
      findApiTokenActivityIds: vi.fn().mockResolvedValue(["activity-api"]),
      loadPage: vi.fn().mockResolvedValue([viaApi, viaWeb]),
    });
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository,
    });

    const page = await service.listActivities({
      actorUserId: null,
      before: null,
    });

    expect(repository.findApiTokenActivityIds).toHaveBeenCalledWith([
      "activity-api",
      "activity-web",
    ]);
    expect(page.activities.map((activity) => activity.viaApiToken)).toEqual([
      true,
      false,
    ]);
  });

  it("撤回交给仓储", async () => {
    const repository = createRepository();
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository,
    });

    await expect(service.undo("activity-1")).resolves.toEqual({
      skipped: 0,
      undone: 1,
    });
    expect(repository.undo).toHaveBeenCalledWith("activity-1");
  });
});

describe("listDayCounts", () => {
  it("按当前账本与筛选读取每天的条数", async () => {
    const dayCounts = [{ count: 3, day: "2026-12-23" }];
    const repository = createRepository({
      loadDayCounts: vi.fn().mockResolvedValue(dayCounts),
    });
    const service = createActivityLogService({
      ledgerId: "ledger-1",
      repository,
    });

    await expect(
      service.listDayCounts({ actorUserId: "user-a", targetType: "merchant" }),
    ).resolves.toBe(dayCounts);
    expect(repository.loadDayCounts).toHaveBeenCalledWith({
      actorUserId: "user-a",
      ledgerId: "ledger-1",
      targetType: "merchant",
    });
  });
});
