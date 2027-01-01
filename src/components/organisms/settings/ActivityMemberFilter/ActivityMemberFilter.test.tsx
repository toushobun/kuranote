import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import { activityMembers } from "test/activityLogFixtures";

import { ActivityMemberFilter } from "./ActivityMemberFilter";

const members = Object.values(activityMembers);

describe("ActivityMemberFilter", () => {
  it("未选时按钮表示所有人，选成员后回调", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ActivityMemberFilter
        members={members}
        onChange={onChange}
        value={null}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: translate("activityLog.allMembers") }),
    );
    await user.click(screen.getByRole("menuitem", { name: /小美/ }));

    expect(onChange).toHaveBeenCalledWith("user-b");
  });

  it("选中时显示成员名字，再选所有人回到 null，选同一个不回调", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ActivityMemberFilter
        members={members}
        onChange={onChange}
        value="user-b"
      />,
    );

    expect(screen.getByText("小美")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "小美" }));
    await user.click(screen.getByRole("menuitem", { name: /小美/ }));
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "小美" }));
    await user.click(
      screen.getByRole("menuitem", {
        name: translate("activityLog.allMembers"),
      }),
    );
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
