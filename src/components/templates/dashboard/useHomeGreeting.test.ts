import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { timeSlotGreetings } from "config/homeGreetingMessages";
import type { HomeGreetingContext } from "lib/homeGreeting/resolveHomeGreeting";

import {
  selectHomeGreeting,
  useHomeGreeting,
  usePreparedHomeGreeting,
} from "./useHomeGreeting";

const context: HomeGreetingContext = {
  enabled: true,
  firstEntryAt: null,
  holidays: [],
  lastEntryAt: null,
};
// 东京 2027-03-10 07:30，平日「早上好」那一段。
const morning = new Date("2027-03-10T07:30:00+09:00");
const morningSubtitles = timeSlotGreetings[2].subtitles;

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
});

describe("selectHomeGreeting", () => {
  it("从当前时间段的句子里随机挑一句", () => {
    expect(
      selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0.99),
    ).toEqual({
      emoji: timeSlotGreetings[2].emoji,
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

describe("预先挑好的下次问候语", () => {
  it("挑完后预先挑好下次的句子（和这次不同），加载画面直接显示", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const shown = selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);

    const { result } = renderHook(() => usePreparedHomeGreeting());

    expect(result.current).toEqual({
      emoji: timeSlotGreetings[2].emoji,
      subtitle: morningSubtitles[1],
      title: "早上好",
    });
    expect(result.current?.subtitle).not.toBe(shown.subtitle);
  });

  it("下次打开时沿用加载画面已显示的句子，加载完不换字", () => {
    selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);
    const later = new Date("2027-03-10T08:10:00+09:00");

    expect(
      selectHomeGreeting(context, later, "Asia/Tokyo", () => 0.99).subtitle,
    ).toBe(morningSubtitles[1]);
  });

  it("过了这个时间段就不再显示预先挑好的句子", () => {
    selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-10T09:00:00+09:00"));

    const { result } = renderHook(() => usePreparedHomeGreeting());

    expect(result.current).toBeNull();
  });

  it("预先挑好的句子不属于当前情况时重新挑", () => {
    selectHomeGreeting(context, morning, "Asia/Tokyo", () => 0);
    const disabled = { ...context, enabled: false };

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
