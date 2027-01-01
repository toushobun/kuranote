import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getTimeSlotGreetings } from "lib/homeGreeting/greetingCopy";
import type { HomeGreetingContext } from "lib/homeGreeting/resolveHomeGreeting";

import { selectHomeGreeting, useHomeGreeting } from "./useHomeGreeting";

const context: HomeGreetingContext = {
  enabled: true,
  firstEntryAt: null,
  holidays: [],
  lastEntryAt: null,
};
// 东京 2027-03-10 07:30，平日「早上好」那一段。
const morning = new Date("2027-03-10T07:30:00+09:00");
const morningSubtitles = getTimeSlotGreetings()[2].subtitles;

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
});

describe("selectHomeGreeting", () => {
  it("从当前时间段的句子里随机挑一句", () => {
    expect(
      selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0.99),
    ).toEqual({
      emoji: getTimeSlotGreetings()[2].emoji,
      subtitle: morningSubtitles[4],
      title: "早上好",
    });
  });

  it("不和上一次打开时出同一句", () => {
    const first = selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);
    const second = selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);

    expect(first.subtitle).toBe(morningSubtitles[0]);
    expect(second.subtitle).toBe(morningSubtitles[1]);
  });

  it("只有一句时照常显示", () => {
    const disabled = { ...context, enabled: false };

    selectHomeGreeting(disabled, morning, "Asia/Tokyo", () => 0);

    expect(
      selectHomeGreeting(disabled, morning, "Asia/Tokyo", () => 0).subtitle,
    ).toBe("每一笔小票都是生活的线索");
  });
});

describe("useHomeGreeting", () => {
  it("没有账本时不挑问候语", () => {
    const { result } = renderHook(() => useHomeGreeting(null));

    expect(result.current).toBeNull();
  });

  it("同一份数据重新渲染时不换句子", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const { rerender, result } = renderHook(() => useHomeGreeting(context));
    const first = result.current;

    act(() => rerender());

    expect(result.current).toBe(first);
    expect(first?.subtitle).toBeTruthy();
  });
});
