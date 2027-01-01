import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import { activityMembers } from "test/activityLogFixtures";

import { ActivityLogRow, type ActivityLogRowProps } from "./ActivityLogRow";

function renderRow(props: Partial<ActivityLogRowProps> = {}) {
  const onOpen = vi.fn();
  const onUndo = vi.fn();
  render(
    <ActivityLogRow
      actor={activityMembers["user-a"]}
      actorUserId="user-a"
      canUndo
      onOpen={onOpen}
      onUndo={onUndo}
      targetText="全家 · ¥1,280 → ¥1,580"
      time="11:40"
      undone={false}
      verb={translate("activityLog.verbs.update")}
      {...props}
    />,
  );
  return { onOpen, onUndo };
}

describe("ActivityLogRow", () => {
  it("点整行打开详情，点撤回只触发撤回", async () => {
    const user = userEvent.setup();
    const { onOpen, onUndo } = renderRow();

    await user.click(
      screen.getByRole("button", { name: translate("activityLog.undo") }),
    );
    expect(onUndo).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: /鄧 修改了记录 全家/ }),
    );
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("已撤回显示标记、不显示撤回按钮", () => {
    renderRow({ undone: true });

    expect(
      screen.getByText(translate("activityLog.undone")),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();
  });

  it("不能撤回时不显示按钮；离开的成员显示占位名", () => {
    renderRow({ actor: null, canUndo: false });

    expect(
      screen.queryByRole("button", { name: translate("activityLog.undo") }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(translate("activityLog.unknownMember")),
    ).toBeInTheDocument();
  });
});
