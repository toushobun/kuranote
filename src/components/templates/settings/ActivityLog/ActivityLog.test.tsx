import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { activityLogMessages as m } from "config/activityLogMessages";
import {
  activityLogNow,
  activityLogPageFixture,
  importActivity,
  merchantMergeActivity,
} from "test/activityLogFixtures";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import type {
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";

import { ActivityLogTemplate } from "./ActivityLog";

function renderTemplate({
  canUndo = true,
  loadPageAction = vi.fn<LoadActivityLogPageAction>(async () => ({
    page: activityLogPageFixture,
  })),
  undoAction = vi.fn<UndoLedgerActivityAction>(async () => ({
    result: { skipped: 0, undone: 1 },
  })),
}: {
  canUndo?: boolean;
  loadPageAction?: LoadActivityLogPageAction;
  undoAction?: UndoLedgerActivityAction;
} = {}) {
  render(
    <ConfirmDialogTestProviders>
      <ActivityLogTemplate
        canUndo={canUndo}
        initialPage={activityLogPageFixture}
        loadPageAction={loadPageAction}
        now={activityLogNow}
        undoAction={undoAction}
      />
    </ConfirmDialogTestProviders>,
  );
  return { loadPageAction, undoAction };
}

describe("ActivityLogTemplate", () => {
  it("按天分组显示，可撤回的行有撤回按钮", () => {
    renderTemplate();

    expect(screen.getByRole("heading", { name: m.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: m.today })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: m.yesterday }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "12月20日" }),
    ).toBeInTheDocument();
    expect(screen.getByText("全家 · ¥1,280 → ¥1,580")).toBeInTheDocument();
    // 修改、批量删除可撤回；已撤回与之后又被改过的不行。
    expect(screen.getAllByRole("button", { name: m.undo })).toHaveLength(2);
    expect(screen.getByText(m.undone)).toBeInTheDocument();
  });

  it("撤回前确认，确认后调用撤回并重新读取", async () => {
    const user = userEvent.setup();
    const { loadPageAction, undoAction } = renderTemplate();

    await user.click(screen.getAllByRole("button", { name: m.undo })[0]);
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(m.confirm.title(m.undoActionLabels.update)),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(m.confirm.balanceChanges),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: m.confirm.confirm }),
    );

    await waitFor(() =>
      expect(undoAction).toHaveBeenCalledWith("activity-update"),
    );
    expect(loadPageAction).toHaveBeenCalledWith({
      actorUserId: null,
      before: null,
      targetType: null,
    });
    expect(await screen.findByText(m.undoSuccess)).toBeInTheDocument();
  });

  it("批量里有改过的记录时，确认弹窗写明并只撤能撤的", async () => {
    const user = userEvent.setup();
    renderTemplate();

    await user.click(screen.getAllByRole("button", { name: m.undo })[1]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(m.confirm.partial(1))).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: m.confirm.confirmCount(1) }),
    ).toBeInTheDocument();
  });

  it("撤回失败时留在弹窗显示原因", async () => {
    const user = userEvent.setup();
    renderTemplate({
      undoAction: vi.fn<UndoLedgerActivityAction>(async () => ({
        error: "这次操作已经不能撤回了",
      })),
    });

    await user.click(screen.getAllByRole("button", { name: m.undo })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: m.confirm.confirm }),
    );

    expect(
      await within(dialog).findByText("这次操作已经不能撤回了"),
    ).toBeInTheDocument();
    expect(screen.queryByText(m.undoSuccess)).not.toBeInTheDocument();
  });

  it("按成员筛选时重新读取", async () => {
    const user = userEvent.setup();
    const { loadPageAction } = renderTemplate();

    await user.click(screen.getByRole("button", { name: m.allMembers }));
    await user.click(await screen.findByRole("menuitem", { name: "小美" }));

    await waitFor(() =>
      expect(loadPageAction).toHaveBeenCalledWith({
        actorUserId: "user-b",
        before: null,
        targetType: null,
      }),
    );
    expect(screen.getByRole("button", { name: "小美" })).toBeInTheDocument();
  });

  it("点开一行显示详情", async () => {
    const user = userEvent.setup();
    renderTemplate();

    await user.click(
      screen.getByRole("button", { name: /鄧 修改了记录 全家/ }),
    );

    expect(
      await screen.findByRole("link", { name: m.viewRecord }),
    ).toBeInTheDocument();
  });

  it("只读成员没有撤回按钮", () => {
    renderTemplate({ canUndo: false });

    expect(
      screen.queryByRole("button", { name: m.undo }),
    ).not.toBeInTheDocument();
  });

  it("按对象种类筛选时重新读取", async () => {
    const user = userEvent.setup();
    const { loadPageAction } = renderTemplate();

    await user.click(
      screen.getByRole("button", { name: m.targetLabels.merchant }),
    );

    await waitFor(() =>
      expect(loadPageAction).toHaveBeenCalledWith({
        actorUserId: null,
        before: null,
        targetType: "merchant",
      }),
    );
  });

  it("撤回合并：确认弹窗标题为「撤回这次合并？」", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialogTestProviders>
        <ActivityLogTemplate
          canUndo
          initialPage={{
            ...activityLogPageFixture,
            activities: [merchantMergeActivity],
          }}
          loadPageAction={vi.fn<LoadActivityLogPageAction>(async () => ({
            page: activityLogPageFixture,
          }))}
          now={activityLogNow}
          undoAction={vi.fn<UndoLedgerActivityAction>(async () => ({
            result: { skipped: 0, undone: 4 },
          }))}
        />
      </ConfirmDialogTestProviders>,
    );

    expect(screen.getByText(m.verbs.entity.merge("商家"))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: m.undo }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(m.confirm.title(m.undoActionLabels.merge)),
    ).toBeInTheDocument();
  });

  it("导入只显示一行摘要、没有撤回按钮；可按账本筛选", async () => {
    const user = userEvent.setup();
    const loadPageAction = vi.fn<LoadActivityLogPageAction>(async () => ({
      page: activityLogPageFixture,
    }));
    render(
      <ConfirmDialogTestProviders>
        <ActivityLogTemplate
          canUndo
          initialPage={{
            ...activityLogPageFixture,
            activities: [importActivity],
          }}
          loadPageAction={loadPageAction}
          now={activityLogNow}
          undoAction={vi.fn<UndoLedgerActivityAction>()}
        />
      </ConfirmDialogTestProviders>,
    );

    expect(screen.getByText(m.verbs.setting.importCreate)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: m.undo }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: m.targetLabels.ledger }),
    );
    await waitFor(() =>
      expect(loadPageAction).toHaveBeenCalledWith({
        actorUserId: null,
        before: null,
        targetType: "ledger",
      }),
    );
  });
});
