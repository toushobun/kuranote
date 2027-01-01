import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import { routePaths, transactionEditHref } from "config/paths";
import type { LedgerActivity } from "internal/activityLog";
import {
  activityLogNow,
  activityMembers,
  activityNames,
  activityTarget,
  entityTarget,
  ledgerActivity,
  merchantMergeActivity,
  updateTarget,
} from "test/activityLogFixtures";

import { ActivityLogDetailDrawer } from "./ActivityLogDetailDrawer";

function renderDrawer(activity: LedgerActivity, canUndo = true) {
  const onUndo = vi.fn();
  render(
    <ActivityLogDetailDrawer
      activity={activity}
      actor={activityMembers["user-a"]}
      canUndo={canUndo}
      names={activityNames}
      now={activityLogNow}
      onClose={vi.fn()}
      onUndo={onUndo}
    />,
  );
  return { onUndo };
}

describe("ActivityLogDetailDrawer", () => {
  it("修改：列出改前 → 改后，可以查看记录和撤回", async () => {
    const user = userEvent.setup();
    const activity = ledgerActivity({ targets: [updateTarget] });
    const { onUndo } = renderDrawer(activity);

    expect(screen.getByText("全家 · 12月23日")).toBeInTheDocument();
    expect(screen.getByText("¥1,280")).toBeInTheDocument();
    expect(screen.getByText("¥1,580")).toBeInTheDocument();
    expect(screen.getByText("现金")).toBeInTheDocument();
    expect(screen.getByText("信用卡")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: translate("activityLog.viewRecord") }),
    ).toHaveAttribute(
      "href",
      transactionEditHref("record-1", routePaths.settingsActivity),
    );

    await user.click(
      screen.getByRole("button", { name: translate("activityLog.undo") }),
    );
    expect(onUndo).toHaveBeenCalledWith(activity);
  });

  it("之后又被改过：显示原因、不显示撤回", () => {
    renderDrawer(
      ledgerActivity({
        targets: [activityTarget({ change: "update", undoStatus: "changed" })],
      }),
    );

    expect(
      screen.getByText(translate("activityLog.undoUnavailable.changed")),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();
  });

  it("批量：逐笔列出，删除的记录不给链接", () => {
    renderDrawer(
      ledgerActivity({
        targets: [
          activityTarget({ change: "delete" }),
          activityTarget({ change: "delete", targetId: "record-2" }),
        ],
      }),
    );

    expect(screen.getAllByText("全家 · ¥1,280")).toHaveLength(2);
    expect(
      screen.queryByRole("link", { name: translate("activityLog.viewRecord") }),
    ).not.toBeInTheDocument();
  });

  it("只读成员看不到撤回", () => {
    renderDrawer(ledgerActivity({ targets: [updateTarget] }), false);

    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();
  });

  it("商家改名：列出名称改前改后，没有查看记录", () => {
    renderDrawer(ledgerActivity({ targets: [entityTarget()] }));

    expect(screen.getByText("商家 · 全家")).toBeInTheDocument();
    expect(screen.getByText("FamilyMart")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: translate("activityLog.viewRecord") }),
    ).not.toBeInTheDocument();
  });

  it("合并：先列商家再列记录", () => {
    renderDrawer(merchantMergeActivity);

    expect(
      screen.getByText(`商家 · 全家${translate("activityLog.archivedSuffix")}`),
    ).toBeInTheDocument();
    expect(screen.getByText("商家 · 7-Eleven")).toBeInTheDocument();
    expect(screen.getAllByText("全家 · ¥1,280")).toHaveLength(2);
  });
});
