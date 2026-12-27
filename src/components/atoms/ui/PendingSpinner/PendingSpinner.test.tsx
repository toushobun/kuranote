import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PendingSpinner } from "./PendingSpinner";

afterEach(() => vi.useRealTimers());

describe("PendingSpinner", () => {
  it("平时显示原内容，处理中持续 150ms 后换成小转圈", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <PendingSpinner pending={false}>
        <span>已选择</span>
      </PendingSpinner>,
    );
    expect(screen.getByText("已选择")).toBeInTheDocument();

    rerender(
      <PendingSpinner pending>
        <span>已选择</span>
      </PendingSpinner>,
    );
    act(() => vi.advanceTimersByTime(149));
    expect(screen.queryByTestId("pending-spinner")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId("pending-spinner")).toBeInTheDocument();
    expect(screen.queryByText("已选择")).not.toBeInTheDocument();
  });

  it("没有原内容时平时什么都不显示", () => {
    const { container } = render(<PendingSpinner pending={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
