// @vitest-environment node

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  consumePendingFilterOpen,
  requestFilterOpenAfterLoad,
} from "./pendingFilterOpen";

afterEach(() => {
  consumePendingFilterOpen();
  vi.useRealTimers();
});

describe("pendingFilterOpen", () => {
  it("加载中点了筛选，页面出来后只接手一次", () => {
    requestFilterOpenAfterLoad();

    expect(consumePendingFilterOpen()).toBe(true);
    expect(consumePendingFilterOpen()).toBe(false);
  });

  it("没点过筛选时不打开", () => {
    expect(consumePendingFilterOpen()).toBe(false);
  });

  it("过了有效期就作废", () => {
    vi.useFakeTimers();
    requestFilterOpenAfterLoad();
    vi.advanceTimersByTime(15_001);

    expect(consumePendingFilterOpen()).toBe(false);
  });
});
