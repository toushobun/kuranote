import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import type { ActivityDayCount, ActivityLogPage } from "internal/activityLog";
import {
  activityDayCountsFixture,
  activityLogNow,
  activityLogPageFixture,
  activityTodayPageFixture,
  importActivity,
  merchantMergeActivity,
  singleActivityDay,
} from "test/activityLogFixtures";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import type {
  LoadActivityLogDayCountsAction,
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";

import { recentActivitySectionKey } from "utils/activityLogDisplay";

import { ActivityLogTemplate } from "./ActivityLog";
import { saveActivityLogViewSnapshot } from "./activityLogViewSnapshot";

function renderTemplate({
  canUndo = true,
  dayCounts = activityDayCountsFixture,
  dayPage = activityTodayPageFixture,
  loadDayCountsAction = vi.fn<LoadActivityLogDayCountsAction>(async () => ({
    dayCounts: activityDayCountsFixture,
  })),
  loadPageAction = vi.fn<LoadActivityLogPageAction>(async () => ({
    page: activityLogPageFixture,
  })),
  undoAction = vi.fn<UndoLedgerActivityAction>(async () => ({
    result: { skipped: 0, undone: 1 },
  })),
}: {
  canUndo?: boolean;
  dayCounts?: ActivityDayCount[];
  dayPage?: ActivityLogPage | null;
  loadDayCountsAction?: LoadActivityLogDayCountsAction;
  loadPageAction?: LoadActivityLogPageAction;
  undoAction?: UndoLedgerActivityAction;
} = {}) {
  render(
    <ConfirmDialogTestProviders>
      <ActivityLogTemplate
        canUndo={canUndo}
        initialDayCounts={dayCounts}
        initialDayPage={dayPage}
        loadDayCountsAction={loadDayCountsAction}
        loadPageAction={loadPageAction}
        now={activityLogNow}
        undoAction={undoAction}
      />
    </ConfirmDialogTestProviders>,
  );
  return { loadDayCountsAction, loadPageAction, undoAction };
}

describe("ActivityLogTemplate", () => {
  it("7 天内一组、更早按月；默认只展开今天，可撤回的行有撤回按钮", () => {
    renderTemplate();

    expect(
      screen.getByRole("heading", { name: translate("activityLog.title") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.recentSection"),
          expanded: String(true),
        }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(translate("activityLog.olderSection")),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: "2026年11月",
          expanded: String(false),
        }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.today"),
          expanded: String(true),
        }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.yesterday"),
          expanded: String(false),
        }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: "12月20日 周日",
          expanded: String(false),
        }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        translate("activityLog.groupCount", { count: String(4) }),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("全家 · ¥1,280 → ¥1,580")).toBeInTheDocument();
    // 今天的修改、批量删除都可撤回。
    expect(
      screen.getAllByRole("button", { name: translate("activityLog.undo") }),
    ).toHaveLength(2);
  });

  it("点开别的日子才读那天的记录", async () => {
    const user = userEvent.setup();
    const { loadPageAction } = renderTemplate({
      loadPageAction: vi.fn<LoadActivityLogPageAction>(async () => ({
        page: {
          ...activityLogPageFixture,
          activities: [activityLogPageFixture.activities[2]],
        },
      })),
    });

    await user.click(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.yesterday"),
          expanded: String(false),
        }),
      }),
    );

    expect(loadPageAction).toHaveBeenCalledWith({
      actorUserId: null,
      before: null,
      day: "2026-12-22",
      targetType: null,
    });
    expect(
      await screen.findByText(translate("activityLog.undone")),
    ).toBeInTheDocument();
  });

  it("收起分组后不显示里面的日子", async () => {
    const user = userEvent.setup();
    renderTemplate();

    await user.click(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.recentSection"),
          expanded: String(true),
        }),
      }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: translate("expandableGroup.toggleLabel", {
            name: translate("activityLog.yesterday"),
            expanded: String(false),
          }),
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("撤回前确认，确认后调用撤回并重新读取", async () => {
    const user = userEvent.setup();
    const { loadDayCountsAction, loadPageAction, undoAction } =
      renderTemplate();

    await user.click(
      screen.getAllByRole("button", { name: translate("activityLog.undo") })[0],
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        translate("activityLog.confirm.title", {
          verb: translate("activityLog.undoActionLabels.update"),
        }),
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(translate("activityLog.confirm.balanceChanges")),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", {
        name: translate("activityLog.confirm.confirm"),
      }),
    );

    await waitFor(() =>
      expect(undoAction).toHaveBeenCalledWith("activity-update"),
    );
    expect(loadDayCountsAction).toHaveBeenCalledWith({
      actorUserId: null,
      targetType: null,
    });
    expect(loadPageAction).toHaveBeenCalledWith({
      actorUserId: null,
      before: null,
      day: "2026-12-23",
      targetType: null,
    });
    expect(
      await screen.findByText(translate("activityLog.undoSuccess")),
    ).toBeInTheDocument();
  });

  it("批量里有改过的记录时，确认弹窗写明并只撤能撤的", async () => {
    const user = userEvent.setup();
    renderTemplate();

    await user.click(
      screen.getAllByRole("button", { name: translate("activityLog.undo") })[1],
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        translate("activityLog.confirm.partial", { count: String(1) }),
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: translate("activityLog.confirm.confirmCount", {
          count: String(1),
        }),
      }),
    ).toBeInTheDocument();
  });

  it("撤回失败时留在弹窗显示原因", async () => {
    const user = userEvent.setup();
    renderTemplate({
      undoAction: vi.fn<UndoLedgerActivityAction>(async () => ({
        error: "这次操作已经不能撤回了",
      })),
    });

    await user.click(
      screen.getAllByRole("button", { name: translate("activityLog.undo") })[0],
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", {
        name: translate("activityLog.confirm.confirm"),
      }),
    );

    expect(
      await within(dialog).findByText("这次操作已经不能撤回了"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(translate("activityLog.undoSuccess")),
    ).not.toBeInTheDocument();
  });

  it("按成员筛选时重新读取条数和最新那天", async () => {
    const user = userEvent.setup();
    const { loadDayCountsAction, loadPageAction } = renderTemplate({
      loadDayCountsAction: vi.fn<LoadActivityLogDayCountsAction>(async () => ({
        dayCounts: [{ count: 1, day: "2026-12-22" }],
      })),
    });

    await user.click(
      screen.getByRole("button", { name: translate("activityLog.allMembers") }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "小美" }));

    await waitFor(() =>
      expect(loadPageAction).toHaveBeenCalledWith({
        actorUserId: "user-b",
        before: null,
        day: "2026-12-22",
        targetType: null,
      }),
    );
    expect(loadDayCountsAction).toHaveBeenCalledWith({
      actorUserId: "user-b",
      targetType: null,
    });
    expect(
      screen.queryByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: "2026年11月",
          expanded: String(false),
        }),
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "小美" })).toBeInTheDocument();
  });

  it("点开一行显示详情", async () => {
    const user = userEvent.setup();
    renderTemplate();

    await user.click(
      screen.getByRole("button", { name: /鄧 修改了记录 全家/ }),
    );

    expect(
      await screen.findByRole("link", {
        name: translate("activityLog.viewRecord"),
      }),
    ).toBeInTheDocument();
  });

  it("点「查看记录」前记下筛选与展开的日子", async () => {
    const user = userEvent.setup();
    renderTemplate();
    await user.click(
      screen.getByRole("button", {
        name: translate("expandableGroup.toggleLabel", {
          name: translate("activityLog.yesterday"),
          expanded: String(false),
        }),
      }),
    );
    await user.click(
      screen.getAllByRole("button", { name: /鄧 修改了记录 全家/ })[0],
    );
    const link = await screen.findByRole("link", {
      name: translate("activityLog.viewRecord"),
    });
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);

    expect(
      JSON.parse(sessionStorage.getItem("kuranote:activity-log-view") ?? "{}"),
    ).toMatchObject({
      days: expect.arrayContaining(["2026-12-23", "2026-12-22"]),
      filters: { actorUserId: null, targetType: null },
    });
  });

  it("返回操作记录时按记下的筛选重新读取，展开原来的日子，只恢复一次", async () => {
    saveActivityLogViewSnapshot({
      days: ["2026-12-22"],
      filters: { actorUserId: null, targetType: "merchant" },
      scrollY: 0,
      sections: [recentActivitySectionKey],
    });
    const { loadDayCountsAction, loadPageAction } = renderTemplate();

    await waitFor(() =>
      expect(loadPageAction).toHaveBeenCalledWith({
        actorUserId: null,
        before: null,
        day: "2026-12-22",
        targetType: "merchant",
      }),
    );
    expect(loadDayCountsAction).toHaveBeenCalledWith({
      actorUserId: null,
      targetType: "merchant",
    });
    expect(sessionStorage.getItem("kuranote:activity-log-view")).toBeNull();
  });

  it("只读成员没有撤回按钮", () => {
    renderTemplate({ canUndo: false });

    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();
  });

  it("按对象种类筛选时重新读取条数", async () => {
    const user = userEvent.setup();
    const { loadDayCountsAction } = renderTemplate();

    await user.click(
      screen.getByRole("button", {
        name: translate("activityLog.targetLabels.merchant"),
      }),
    );

    await waitFor(() =>
      expect(loadDayCountsAction).toHaveBeenCalledWith({
        actorUserId: null,
        targetType: "merchant",
      }),
    );
  });

  it("没有操作记录时显示空状态", () => {
    renderTemplate({ dayCounts: [], dayPage: null });

    expect(
      screen.getByText(translate("activityLog.empty")),
    ).toBeInTheDocument();
  });

  it("撤回合并：确认弹窗标题为「撤回这次合并？」", async () => {
    const user = userEvent.setup();
    const { dayCounts, page } = singleActivityDay(merchantMergeActivity);
    renderTemplate({ dayCounts, dayPage: page });

    expect(
      screen.getByText(
        translate("activityLog.verbs.entity.merge", { label: "商家" }),
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: translate("activityLog.undo") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        translate("activityLog.confirm.title", {
          verb: translate("activityLog.undoActionLabels.merge"),
        }),
      ),
    ).toBeInTheDocument();
  });

  it("导入只显示一行摘要、没有撤回按钮；可按账本筛选", async () => {
    const user = userEvent.setup();
    const { dayCounts, page } = singleActivityDay(importActivity);
    const { loadDayCountsAction } = renderTemplate({
      dayCounts,
      dayPage: page,
    });

    expect(
      screen.getByText(translate("activityLog.verbs.setting.importCreate")),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: translate("activityLog.targetLabels.ledger"),
      }),
    );
    await waitFor(() =>
      expect(loadDayCountsAction).toHaveBeenCalledWith({
        actorUserId: null,
        targetType: "ledger",
      }),
    );
  });
});
