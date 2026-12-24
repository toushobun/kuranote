import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LedgerMemberAvatar } from "./LedgerMemberAvatar";

afterEach(() => {
  cleanup();
});

describe("LedgerMemberAvatar", () => {
  it("有头像图时显示图片", () => {
    const { container } = render(
      <LedgerMemberAvatar
        avatarUrl="https://example.com/a.png"
        displayColor="amber"
      />,
    );

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://example.com/a.png",
    );
  });

  it("没有头像图时显示人物图标", () => {
    render(<LedgerMemberAvatar avatarUrl={null} displayColor="sakura" />);

    expect(screen.getByTestId("PersonRoundedIcon")).toBeInTheDocument();
  });

  it("待邀请成员显示空心人物图标", () => {
    render(<LedgerMemberAvatar variant="placeholder" />);

    expect(screen.getByTestId("PersonOutlineRoundedIcon")).toBeInTheDocument();
  });
});
