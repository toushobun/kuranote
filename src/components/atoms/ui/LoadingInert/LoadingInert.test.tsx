import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoadingInert } from "./LoadingInert";

describe("LoadingInert", () => {
  it("直接显示按钮但不能操作，也不改变按钮样子", () => {
    render(
      <LoadingInert>
        <button type="button">新增</button>
      </LoadingInert>,
    );
    const button = screen.getByText("新增");
    expect(button.closest("[inert]")).not.toBeNull();
    expect(button).not.toBeDisabled();
  });
});
