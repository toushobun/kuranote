import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EntityAvatarEditor } from "./EntityAvatarEditor";

afterEach(cleanup);

const baseProps = {
  iconUrl: "https://example.com/icon.png",
  kind: "merchant" as const,
  name: "LIFE超市",
  onClear: vi.fn(),
  status: "success" as const,
  toneKey: "merchant-1",
};

describe("EntityAvatarEditor", () => {
  it("已获取时只显示状态和改用文字图标，不显示说明", () => {
    const onClear = vi.fn();
    const { container } = render(
      <EntityAvatarEditor {...baseProps} onClear={onClear} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("已获取图标");
    expect(container.querySelectorAll("p")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "改用文字图标" }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("获取失败时显示失败原因", () => {
    render(
      <EntityAvatarEditor
        {...baseProps}
        error="网址无法访问"
        iconUrl=""
        status="error"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("没有获取到图标");
    expect(screen.getByText("网址无法访问")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "改用文字图标" }),
    ).not.toBeInTheDocument();
  });
});
