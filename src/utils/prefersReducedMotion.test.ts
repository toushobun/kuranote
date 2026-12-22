import { afterEach, describe, expect, it } from "vitest";

import { mockMatchMedia } from "test/matchMedia";

import { prefersReducedMotion } from "./prefersReducedMotion";

let restoreMatchMedia: (() => void) | null = null;

afterEach(() => {
  restoreMatchMedia?.();
  restoreMatchMedia = null;
});

describe("prefersReducedMotion", () => {
  it("跟随系统「减弱动态效果」设置", () => {
    restoreMatchMedia = mockMatchMedia(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it("不支持 matchMedia 时视为未开启", () => {
    expect(prefersReducedMotion()).toBe(false);
  });
});
