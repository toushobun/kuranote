import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import {
  QuickRecordPawBurst,
  quickRecordPawBurstRemoveAfter,
  quickRecordPawOffset,
} from "./QuickRecordPawBurst";

const { count } = designTokens.motion.quickRecordPawBurst;

afterEach(() => {
  cleanup();
});

describe("QuickRecordPawBurst", () => {
  it("按设定数量画出爪印", () => {
    const { container } = render(<QuickRecordPawBurst onDone={vi.fn()} />);

    expect(
      within(container)
        .getByTestId("quick-record-paw-burst")
        .querySelectorAll("svg"),
    ).toHaveLength(count);
  });

  it("飞完时调用 onDone", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<QuickRecordPawBurst onDone={onDone} />);

    vi.advanceTimersByTime(quickRecordPawBurstRemoveAfter - 1);
    expect(onDone).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("爪印左右对称地朝上方散开", () => {
    const first = quickRecordPawOffset(0);
    const last = quickRecordPawOffset(count - 1);

    expect(first.dx).toBe(-last.dx);
    expect(first.dy).toBe(last.dy);
    expect(first.rotate).toBe(-last.rotate);
    for (let index = 0; index < count; index += 1)
      expect(quickRecordPawOffset(index).dy).toBeLessThan(0);
  });
});
