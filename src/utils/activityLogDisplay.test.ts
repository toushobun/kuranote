import { describe, expect, it } from "vitest";

import { translate } from "i18n/translate";
import {
  activityLogNow,
  activityNames,
  activitySnapshot,
  activityTarget,
  entitySnapshot,
  entityTarget,
  importActivity,
  ledgerActivity,
  merchantMergeActivity,
  settingTarget,
  updateTarget,
} from "test/activityLogFixtures";

import {
  buildActivityDiffRows,
  buildEntityDiffRows,
  buildSettingDiffRows,
  buildTargetDiffRows,
  formatActivityDateTime,
  formatActivityTime,
  activityTouchesRecords,
  getActivityActor,
  getActivityActorLabel,
  getActivityBlockedReason,
  getActivityShape,
  getActivityTargetHeading,
  getActivityTargetText,
  getActivityUndoLabel,
  getActivityUndoView,
  getActivityVerb,
  getSingleTargetText,
  groupActivityDays,
  recentActivitySectionKey,
} from "./activityLogDisplay";

describe("操作记录显示", () => {
  it("经 API 令牌写入的操作人标为 AI 代为操作；定期记账优先", () => {
    const members = {
      "user-1": { avatarUrl: null, color: null, name: "鄧", userId: "user-1" },
    };

    const aiActor = getActivityActor(
      members,
      ledgerActivity({ actorUserId: "user-1", viaApiToken: true }),
    );
    expect(aiActor).toMatchObject({ name: "鄧", viaAi: true });
    expect(getActivityActorLabel(aiActor)).toBe("鄧（AI）");
    const handActor = getActivityActor(
      members,
      ledgerActivity({ actorUserId: "user-1" }),
    );
    expect(handActor).toMatchObject({ name: "鄧", viaAi: false });
    expect(getActivityActorLabel(handActor)).toBe("鄧");
    expect(getActivityActorLabel(null)).toBe(
      translate("activityLog.unknownMember"),
    );
    expect(
      getActivityActor(
        members,
        ledgerActivity({
          actorUserId: "user-1",
          recurringAuto: true,
          viaApiToken: true,
        }),
      ),
    ).toMatchObject({
      avatarUrl: "/icons/icon-192.png",
      name: translate("activityLog.recurringActor"),
      viaAi: false,
    });
  });

  it("7 天内（含撤回期限那天）一组按天，更早的按月分组", () => {
    // 基准 2026-12-23 12:00（东京）：7 天前是 12-16 12:00，12-16 那天还在「7 天内」。
    const sections = groupActivityDays(
      [
        { count: 2, day: "2026-12-23" },
        { count: 1, day: "2026-12-22" },
        { count: 4, day: "2026-12-20" },
        { count: 3, day: "2026-12-16" },
        { count: 5, day: "2026-12-15" },
        { count: 6, day: "2026-12-01" },
        { count: 7, day: "2026-11-30" },
      ],
      activityLogNow,
    );

    expect(
      sections.map(({ count, key, label }) => ({ count, key, label })),
    ).toEqual([
      {
        count: 10,
        key: recentActivitySectionKey,
        label: translate("activityLog.recentSection"),
      },
      { count: 11, key: "2026-12", label: "2026年12月" },
      { count: 7, key: "2026-11", label: "2026年11月" },
    ]);
    expect(sections[0].days.map((day) => day.label)).toEqual([
      translate("activityLog.today"),
      translate("activityLog.yesterday"),
      "12月20日 周日",
      "12月16日 周三",
    ]);
    expect(sections[1].days.map((day) => day.day)).toEqual([
      "2026-12-15",
      "2026-12-01",
    ]);
    expect(groupActivityDays([], activityLogNow)).toEqual([]);
  });

  it("时间按东京时间显示", () => {
    expect(formatActivityTime("2026-12-23T02:40:00.000Z")).toBe("11:40");
    expect(
      formatActivityDateTime("2026-12-20T09:00:00.000Z", activityLogNow),
    ).toBe("12月20日 18:00");
  });

  it("动作文案区分单笔、批量与撤回", () => {
    expect(getActivityVerb(ledgerActivity())).toBe(
      translate("activityLog.verbs.create"),
    );
    expect(
      getActivityVerb(
        ledgerActivity({
          targets: [
            activityTarget({ change: "delete" }),
            activityTarget({ change: "delete", targetId: "r2" }),
          ],
        }),
      ),
    ).toBe(translate("activityLog.verbs.batchDelete", { count: String(2) }));
    expect(
      getActivityVerb(
        ledgerActivity({
          targets: [
            activityTarget({ change: "delete" }),
            activityTarget({ change: "update", targetId: "r2" }),
          ],
        }),
      ),
    ).toBe(translate("activityLog.verbs.batch", { count: String(2) }));
    expect(getActivityVerb(ledgerActivity({ undoOf: "x" }))).toBe(
      translate("activityLog.verbs.undo"),
    );
    expect(getActivityUndoLabel(ledgerActivity())).toBe(
      translate("activityLog.undoActionLabels.create"),
    );
  });

  it("对象文案：修改金额显示改前 → 改后，批量显示笔数", () => {
    expect(
      getActivityTargetText(
        ledgerActivity({ targets: [updateTarget] }),
        activityNames,
      ),
    ).toBe("全家 · ¥1,280 → ¥1,580");
    expect(
      getActivityTargetText(
        ledgerActivity({
          targets: [activityTarget(), activityTarget({ targetId: "r2" })],
        }),
        activityNames,
      ),
    ).toBe(translate("activityLog.recordCount", { count: String(2) }));
    expect(getSingleTargetText(activityTarget(), activityNames)).toBe(
      "全家 · ¥1,280",
    );
    expect(getActivityTargetHeading(updateTarget, activityNames)).toBe(
      "全家 · 12月23日",
    );
  });

  it("撤回状态：能撤几笔、全部不能撤时给出原因", () => {
    expect(
      getActivityUndoView(
        ledgerActivity({
          targets: [
            activityTarget(),
            activityTarget({ targetId: "r2", undoStatus: "changed" }),
          ],
        }),
      ),
    ).toEqual({ blockedCount: 1, kind: "available", undoableCount: 1 });

    const blocked = getActivityUndoView(
      ledgerActivity({ targets: [activityTarget({ undoStatus: "linked" })] }),
    );
    expect(blocked.kind).toBe("blocked");
    if (blocked.kind === "blocked")
      expect(getActivityBlockedReason(blocked.target)).toBe(
        translate("activityLog.undoUnavailable.linked"),
      );

    expect(
      getActivityUndoView(ledgerActivity({ undoneAt: "2026-12-23T00:00:00Z" })),
    ).toEqual({ kind: "undone" });
    expect(getActivityUndoView(ledgerActivity({ undoOf: "x" }))).toEqual({
      kind: "none",
    });
    expect(
      getActivityUndoView(
        ledgerActivity({
          targets: [activityTarget({ undoStatus: "expired" })],
        }),
      ),
    ).toEqual({ kind: "none" });
  });

  it("修改详情只列出有变化的项目", () => {
    const rows = buildTargetDiffRows(updateTarget, activityNames);

    expect(rows).toEqual([
      {
        after: "¥1,580",
        before: "¥1,280",
        label: translate("activityLog.diffLabels.amount"),
      },
      {
        after: "信用卡",
        before: "现金",
        label: translate("activityLog.diffLabels.account"),
      },
    ]);
  });

  it("备注、分类、照片变化也会列出，空值显示「无」", () => {
    const rows = buildActivityDiffRows(
      activitySnapshot(),
      activitySnapshot({
        attachments: [{ id: "p1" }],
        items: [
          {
            accountId: null,
            amount: 1280,
            balanceDelta: null,
            categoryId: "category-daily",
            id: "item-1",
          },
        ],
        note: "牛奶",
      }),
      activityNames,
    );

    expect(rows.map((row) => [row.label, row.before, row.after])).toEqual([
      [translate("activityLog.diffLabels.category"), "餐饮", "日用品"],
      [
        translate("activityLog.diffLabels.note"),
        translate("activityLog.emptyValue"),
        "牛奶",
      ],
      [
        translate("activityLog.diffLabels.photos"),
        translate("activityLog.photoCount", { count: String(0) }),
        translate("activityLog.photoCount", { count: String(1) }),
      ],
    ]);
  });

  it("商家改名：动作、对象与改前改后", () => {
    const activity = ledgerActivity({ targets: [entityTarget()] });

    expect(getActivityVerb(activity)).toBe(
      translate("activityLog.verbs.entity.update", { label: "商家" }),
    );
    expect(getActivityTargetText(activity, activityNames)).toBe(
      "FamilyMart → 全家",
    );
    expect(getActivityUndoLabel(activity)).toBe(
      translate("activityLog.undoActionLabels.update"),
    );
    expect(activityTouchesRecords(activity)).toBe(false);
    expect(buildTargetDiffRows(entityTarget(), activityNames)).toEqual([
      {
        after: "全家",
        before: "FamilyMart",
        label: translate("activityLog.diffLabels.name"),
      },
    ]);
    expect(getActivityTargetHeading(entityTarget(), activityNames)).toBe(
      "商家 · 全家",
    );
  });

  it("合并商家：显示被合并方 → 保留方与影响的记录数", () => {
    expect(getActivityShape(merchantMergeActivity).kind).toBe("merge");
    expect(getActivityVerb(merchantMergeActivity)).toBe(
      translate("activityLog.verbs.entity.merge", { label: "商家" }),
    );
    expect(getActivityTargetText(merchantMergeActivity, activityNames)).toBe(
      `全家 → 7-Eleven · ${translate("activityLog.recordCount", { count: String(2) })}`,
    );
    expect(getActivityUndoLabel(merchantMergeActivity)).toBe(
      translate("activityLog.undoActionLabels.merge"),
    );
    expect(activityTouchesRecords(merchantMergeActivity)).toBe(true);
    expect(
      getSingleTargetText(merchantMergeActivity.targets[0], activityNames),
    ).toBe(`商家 · 全家${translate("activityLog.archivedSuffix")}`);
  });

  it("移动分类：显示原大分类 → 新大分类", () => {
    const activity = ledgerActivity({
      targets: [
        entityTarget({
          after: {
            archived: false,
            kind: "expense",
            name: "咖啡",
            parentId: "category-life",
          },
          before: {
            archived: false,
            kind: "expense",
            name: "咖啡",
            parentId: "category-eat",
          },
          targetType: "category",
        }),
      ],
    });

    expect(getActivityVerb(activity)).toBe(
      translate("activityLog.verbs.entity.move"),
    );
    expect(getActivityTargetText(activity, activityNames)).toBe(
      "咖啡 · 饮食 → 生活",
    );
  });

  it("一次删除多个分类", () => {
    const archived = (name: string, id: string) =>
      entityTarget({
        after: { archived: true, kind: "expense", name, parentId: null },
        before: { archived: false, kind: "expense", name, parentId: null },
        change: "delete",
        targetId: id,
        targetType: "category",
      });
    const activity = ledgerActivity({
      targets: [archived("饮食", "c1"), archived("早餐", "c2")],
    });

    expect(getActivityVerb(activity)).toBe(
      translate("activityLog.verbs.entity.many", {
        verb: translate("activityLog.entityChangeVerbs.delete"),
        count: String(2),
        label: "分类",
      }),
    );
    expect(getActivityTargetText(activity, activityNames)).toBe("饮食、早餐");
    expect(getActivityUndoLabel(activity)).toBe(
      translate("activityLog.undoActionLabels.batch"),
    );
  });

  it("删除商家分类时只显示商家分类，不显示去掉关联的商家", () => {
    const activity = ledgerActivity({
      targets: [
        entityTarget({
          after: { archived: false, kind: null, name: "全家", parentId: null },
          before: { archived: false, kind: null, name: "全家", parentId: null },
          change: "update",
          targetId: "m1",
          targetType: "merchant",
        }),
        entityTarget({
          after: { archived: true, kind: null, name: "便利店", parentId: null },
          before: {
            archived: false,
            kind: null,
            name: "便利店",
            parentId: null,
          },
          change: "delete",
          targetId: "t1",
          targetType: "merchant_tag",
        }),
      ],
      targetCount: 2,
    });

    expect(getActivityVerb(activity)).toBe("删除了商家分类");
    expect(getActivityTargetText(activity, activityNames)).toBe("便利店");
    expect(getActivityUndoLabel(activity)).toBe(
      translate("activityLog.undoActionLabels.delete"),
    );
  });

  it("商家等不能撤回的原因", () => {
    expect(
      getActivityBlockedReason(entityTarget({ undoStatus: "forbidden" })),
    ).toBe(translate("activityLog.undoUnavailable.entityForbidden"));
    expect(
      getActivityBlockedReason(entityTarget({ undoStatus: "changed" })),
    ).toBe(translate("activityLog.undoUnavailable.entityChanged"));
  });

  it("分类与账户的改前改后", () => {
    expect(
      buildEntityDiffRows(
        entitySnapshot({
          aliases: undefined,
          note: undefined,
          parentId: "category-eat",
          tagIds: undefined,
          type: "expense",
          websiteUrl: undefined,
        }),
        entitySnapshot({
          aliases: undefined,
          note: undefined,
          parentId: "category-life",
          tagIds: undefined,
          type: "expense",
          websiteUrl: undefined,
        }),
        activityNames,
      ),
    ).toEqual([
      {
        after: "生活",
        before: "饮食",
        label: translate("activityLog.diffLabels.parent"),
      },
    ]);

    const account = (overrides: Parameters<typeof entitySnapshot>[0]) =>
      entitySnapshot({
        aliases: undefined,
        closingDay: null,
        creditLimit: null,
        currency: "JPY",
        holders: [],
        name: "信用卡",
        note: undefined,
        paymentDueDay: null,
        tagIds: undefined,
        type: "credit_card",
        ...overrides,
      });
    expect(
      buildEntityDiffRows(
        account({}),
        account({ closingDay: 15, creditLimit: 300000 }),
        activityNames,
      ),
    ).toEqual([
      {
        after: translate("activityLog.dayOfMonth", { day: String(15) }),
        before: translate("activityLog.emptyValue"),
        label: translate("activityLog.diffLabels.closingDay"),
      },
      {
        after: "¥300,000",
        before: translate("activityLog.emptyValue"),
        label: translate("activityLog.diffLabels.creditLimit"),
      },
    ]);
  });

  it("账本设置：动作、对象、改前改后，不能撤回也不显示原因", () => {
    const activity = ledgerActivity({ targets: [settingTarget()] });
    expect(getActivityShape(activity).kind).toBe("settings");
    expect(getActivityVerb(activity)).toBe(
      translate("activityLog.verbs.setting.ledgerUpdate"),
    );
    expect(getActivityTargetText(activity, activityNames)).toBe(
      "家庭账本 → 我们的账本",
    );
    expect(getActivityUndoView(activity)).toEqual({ kind: "none" });
    expect(buildTargetDiffRows(settingTarget(), activityNames)).toEqual([
      {
        after: "我们的账本",
        before: "家庭账本",
        label: translate("activityLog.diffLabels.name"),
      },
    ]);
    expect(
      buildTargetDiffRows(
        settingTarget({
          afterSnapshot: {
            baseCurrency: "JPY",
            multiAccountPaymentEnabled: true,
            name: "家庭账本",
            specialStatusEnabled: false,
          },
          beforeSnapshot: {
            baseCurrency: "JPY",
            multiAccountPaymentEnabled: false,
            name: "家庭账本",
            specialStatusEnabled: false,
          },
        }),
        activityNames,
      ),
    ).toEqual([
      {
        after: translate("activityLog.switchValues.on"),
        before: translate("activityLog.switchValues.off"),
        label: translate("activityLog.diffLabels.multiAccountPayment"),
      },
    ]);
  });

  it("账本设置：列表里直接写出改了哪一项", () => {
    const toggled = ledgerActivity({
      targets: [
        settingTarget({
          afterSnapshot: {
            baseCurrency: "CNY",
            multiAccountPaymentEnabled: true,
            name: "家庭账本",
            specialStatusEnabled: false,
          },
          before: {
            failureCount: null,
            name: "家庭账本",
            role: null,
            successCount: null,
          },
          after: {
            failureCount: null,
            name: "家庭账本",
            role: null,
            successCount: null,
          },
        }),
      ],
    });
    expect(getActivityTargetText(toggled, activityNames)).toBe(
      "默认货币 JPY → CNY、多账户付款 关闭 → 开启",
    );
    // 快照过期后只剩账本名。
    expect(
      getActivityTargetText(
        ledgerActivity({
          targets: [
            settingTarget({
              afterSnapshot: null,
              before: null,
              beforeSnapshot: null,
            }),
          ],
        }),
        activityNames,
      ),
    ).toBe("我们的账本");
  });

  it("成员：加入、改角色、移除与自己退出", () => {
    const member = (overrides: Parameters<typeof settingTarget>[0]) =>
      settingTarget({
        after: {
          failureCount: null,
          name: "小美",
          role: "admin",
          successCount: null,
        },
        afterSnapshot: {
          name: "小美",
          role: "admin",
          status: "active",
          userId: "user-b",
        },
        before: {
          failureCount: null,
          name: "小美",
          role: "member",
          successCount: null,
        },
        beforeSnapshot: {
          name: "小美",
          role: "member",
          status: "active",
          userId: "user-b",
        },
        targetId: "member-b",
        targetType: "member",
        ...overrides,
      });
    const roleChange = ledgerActivity({ targets: [member({})] });
    expect(getActivityVerb(roleChange)).toBe(
      translate("activityLog.verbs.setting.memberRole"),
    );
    expect(getActivityTargetText(roleChange, activityNames)).toBe(
      "小美 · 成员 → 管理员",
    );
    expect(buildTargetDiffRows(member({}), activityNames)).toEqual([
      {
        after: "管理员",
        before: "成员",
        label: translate("activityLog.diffLabels.role"),
      },
    ]);
    expect(
      getActivityVerb(
        ledgerActivity({ targets: [member({ change: "create" })] }),
      ),
    ).toBe(translate("activityLog.verbs.setting.memberJoin"));
    expect(
      getActivityVerb(
        ledgerActivity({ targets: [member({ change: "delete" })] }),
      ),
    ).toBe(translate("activityLog.verbs.setting.memberRemove"));
    expect(
      getActivityVerb(
        ledgerActivity({
          actorUserId: "user-b",
          targets: [member({ change: "delete" })],
        }),
      ),
    ).toBe(translate("activityLog.verbs.setting.memberLeave"));
  });

  it("邀请与导入", () => {
    const invite = settingTarget({
      after: {
        failureCount: null,
        name: "小明",
        role: "member",
        successCount: null,
      },
      afterSnapshot: null,
      before: null,
      beforeSnapshot: null,
      change: "create",
      targetType: "invite",
    });
    const inviteActivity = ledgerActivity({ targets: [invite] });
    expect(getActivityVerb(inviteActivity)).toBe(
      translate("activityLog.verbs.setting.inviteCreate"),
    );
    expect(getActivityTargetText(inviteActivity, activityNames)).toBe(
      "小明 · 成员",
    );
    expect(
      getActivityVerb(
        ledgerActivity({ targets: [{ ...invite, change: "delete" }] }),
      ),
    ).toBe(translate("activityLog.verbs.setting.inviteRevoke"));

    expect(getActivityVerb(importActivity)).toBe(
      translate("activityLog.verbs.setting.importCreate"),
    );
    expect(getActivityTargetText(importActivity, activityNames)).toBe(
      `随手记.xlsx · ${translate("activityLog.importCountsWithFailure", { success: String(120), failure: String(3) })}`,
    );
    expect(translate("activityLog.importCounts", { success: String(5) })).toBe(
      "成功 5 笔",
    );
    expect(getSingleTargetText(importActivity.targets[0], activityNames)).toBe(
      "导入 · 随手记.xlsx",
    );
    expect(activityTouchesRecords(importActivity)).toBe(false);
  });

  it("定期记账：新增、开关、修改与删除", () => {
    const snapshot = {
      autoTime: "12:00",
      content: {
        accountId: "account-card",
        amount: 80000,
        categoryIds: ["category-life"],
        merchantId: "merchant-family",
        note: null,
        targetAccountId: null,
        type: "expense" as const,
      },
      dueAction: "auto",
      enabled: true,
      endDate: null,
      name: "房租",
      schedule: {
        dayOfMonth: 25,
        dayRule: "fixed" as const,
        endDate: null,
        frequency: "monthly" as const,
        holidayCountry: "jp" as const,
        holidayShift: "next" as const,
        month: null,
        startDate: "2026-12-01",
        weekday: null,
      },
    };
    const summary = {
      failureCount: null,
      name: "房租",
      role: null,
      successCount: null,
    };
    const recurring = (overrides: Parameters<typeof settingTarget>[0]) =>
      settingTarget({
        after: summary,
        afterSnapshot: snapshot,
        before: summary,
        beforeSnapshot: snapshot,
        targetId: "recurring-1",
        targetType: "recurring",
        ...overrides,
      });

    expect(
      getActivityVerb(
        ledgerActivity({ targets: [recurring({ change: "create" })] }),
      ),
    ).toBe(translate("activityLog.verbs.setting.recurringCreate"));
    expect(
      getActivityVerb(
        ledgerActivity({ targets: [recurring({ change: "delete" })] }),
      ),
    ).toBe(translate("activityLog.verbs.setting.recurringDelete"));

    const disabled = ledgerActivity({
      targets: [recurring({ afterSnapshot: { ...snapshot, enabled: false } })],
    });
    expect(getActivityVerb(disabled)).toBe(
      translate("activityLog.verbs.setting.recurringDisable"),
    );
    expect(getActivityTargetText(disabled, activityNames)).toBe("房租");

    const edited = ledgerActivity({
      targets: [
        recurring({
          afterSnapshot: {
            ...snapshot,
            content: { ...snapshot.content, amount: 85000 },
            schedule: {
              ...snapshot.schedule,
              dayRule: "last_workday",
              holidayShift: "none",
            },
          },
        }),
      ],
    });
    expect(getActivityVerb(edited)).toBe(
      translate("activityLog.verbs.setting.recurringUpdate"),
    );
    expect(getActivityTargetText(edited, activityNames)).toBe(
      "日期 每月 25 日 · 遇休息日顺延 → 每月最后一个工作日、记什么 全家 · ¥80,000 → 全家 · ¥85,000",
    );
    // 旧格式（只比较是否改过的摘要值）不显示。
    expect(
      buildSettingDiffRows(
        { ...snapshot, content: "c1", schedule: "s1" },
        { ...snapshot, content: "c2", schedule: "s2" },
        activityNames,
      ),
    ).toEqual([]);

    const unnamed = recurring({
      after: { ...summary, name: "" },
      before: null,
      beforeSnapshot: null,
      change: "create",
    });
    expect(getSingleTargetText(unnamed, activityNames)).toBe(
      `定期记账 · ${translate("activityLog.unnamed")}`,
    );
  });
});
