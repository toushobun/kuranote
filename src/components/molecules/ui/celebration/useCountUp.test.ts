import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { mockMatchMedia } from "test/matchMedia";

import { useCountUp } from "./useCountUp";

let restoreMatchMedia: (() => void) | null = null;

afterEach(() => {
  restoreMatchMedia?.();
  restoreMatchMedia = null;
});

describe("useCountUp", () => {
  it("从 0 开始跳到最终值", async () => {
    const { result } = renderHook(() => useCountUp(12));

    expect(result.current).toBe(0);
    await waitFor(() => {
      expect(result.current).toBe(12);
    });
  });

  it("系统开启减弱动态效果时直接显示最终值", () => {
    restoreMatchMedia = mockMatchMedia(true);

    const { result } = renderHook(() => useCountUp(12));

    expect(result.current).toBe(12);
  });
});
