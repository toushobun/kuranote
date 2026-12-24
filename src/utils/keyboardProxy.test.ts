import { afterEach, describe, expect, it, vi } from "vitest";

import {
  openKeyboardBeforeNavigation,
  releaseKeyboardProxy,
} from "./keyboardProxy";

const proxySelector = "[data-keyboard-proxy]";

describe("keyboardProxy", () => {
  afterEach(() => {
    releaseKeyboardProxy();
    vi.useRealTimers();
  });

  it("点按时聚焦临时输入框，新页面接手后删掉", () => {
    openKeyboardBeforeNavigation();
    const proxy = document.querySelector(proxySelector);
    expect(proxy).not.toBeNull();
    expect(document.activeElement).toBe(proxy);

    releaseKeyboardProxy();
    expect(document.querySelector(proxySelector)).toBeNull();
  });

  it("连续点按只保留一个临时输入框", () => {
    openKeyboardBeforeNavigation();
    openKeyboardBeforeNavigation();
    expect(document.querySelectorAll(proxySelector)).toHaveLength(1);
  });

  it("新页面迟迟没有接手时自动删掉", () => {
    vi.useFakeTimers();
    openKeyboardBeforeNavigation();
    vi.advanceTimersByTime(3000);
    expect(document.querySelector(proxySelector)).toBeNull();
  });
});
