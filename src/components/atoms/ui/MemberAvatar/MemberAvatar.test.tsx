import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MemberAvatar } from "./MemberAvatar";

describe("MemberAvatar", () => {
  it("没有头像图时显示名字首字", () => {
    render(<MemberAvatar color="sky" name="鄧淞文" seed="u1" />);
    expect(screen.getByText("鄧")).toBeInTheDocument();
  });

  it("有头像图时显示图片", () => {
    const { container } = render(
      <MemberAvatar
        avatarUrl="https://example.com/a.png"
        color={null}
        name="小美"
        seed="u2"
      />,
    );
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://example.com/a.png",
    );
    expect(screen.queryByText("小")).not.toBeInTheDocument();
  });
});
