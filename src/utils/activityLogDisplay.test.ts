import { describe, expect, it } from "vitest";

import { activityLogMessages as m } from "config/activityLogMessages";
import {
  activityLogNow,
  activityNames,
  activitySnapshot,
  activityTarget,
  ledgerActivity,
  updateTarget,
} from "test/activityLogFixtures";

import {
  buildActivityDiffRows,
  formatActivityDateTime,
  formatActivityTime,
  getActivityBlockedReason,
  getActivityTargetHeading,
  getActivityTargetText,
  getActivityUndoLabel,
  getActivityUndoView,
  getActivityVerb,
  getSingleTargetText,
  groupActivitiesByDay,
} from "./activityLogDisplay";

describe("操作记录显示", () => {
  it("按东京时间分成今天、昨天和日期", () => {
    const groups = groupActivitiesByDay(
      [
        ledgerActivity({ createdAt: "2026-12-23T02:40:00.000Z", id: "a" }),
        ledgerActivity({ createdAt: "2026-12-22T16:10:00.000Z", id: "b" }),
        ledgerActivity({ createdAt: "2026-12-22T12:00:00.000Z", id: "c" }),
        ledgerActivity({ createdAt: "2026-12-20T09:00:00.000Z", id: "d" }),
      ],
      activityLogNow,
    );

    expect(groups.map((group) => group.label)).toEqual([
      m.today,
      m.yesterday,
      "12月20日",
    ]);
    expect(groups[0].activities.map((activity) => activity.id)).toEqual([
      "a",
      "b",
    ]);
    expect(formatActivityTime("2026-12-23T02:40:00.000Z")).toBe("11:40");
    expect(
      formatActivityDateTime("2026-12-20T09:00:00.000Z", activityLogNow),
    ).toBe("12月20日 18:00");
  });

  it("动作文案区分单笔、批量与撤回", () => {
    expect(getActivityVerb(ledgerActivity())).toBe(m.verbs.create);
    expect(
      getActivityVerb(
        ledgerActivity({
          targets: [
            activityTarget({ change: "delete" }),
            activityTarget({ change: "delete", targetId: "r2" }),
          ],
        }),
      ),
    ).toBe(m.verbs.batchDelete(2));
    expect(
      getActivityVerb(
        ledgerActivity({
          targets: [
            activityTarget({ change: "delete" }),
            activityTarget({ change: "update", targetId: "r2" }),
          ],
        }),
      ),
    ).toBe(m.verbs.batch(2));
    expect(getActivityVerb(ledgerActivity({ undoOf: "x" }))).toBe(m.verbs.undo);
    expect(getActivityUndoLabel(ledgerActivity())).toBe(
      m.undoActionLabels.create,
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
    ).toBe(m.recordCount(2));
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
        m.undoUnavailable.linked,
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
    const rows = buildActivityDiffRows(
      updateTarget.beforeSnapshot!,
      updateTarget.afterSnapshot!,
      activityNames,
    );

    expect(rows).toEqual([
      { after: "¥1,580", before: "¥1,280", label: m.diffLabels.amount },
      { after: "信用卡", before: "现金", label: m.diffLabels.account },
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
      [m.diffLabels.category, "餐饮", "日用品"],
      [m.diffLabels.note, m.emptyValue, "牛奶"],
      [m.diffLabels.photos, m.photoCount(0), m.photoCount(1)],
    ]);
  });
});
