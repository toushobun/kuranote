import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ reduceMotion: false }));

vi.mock("utils/prefersReducedMotion", () => ({
  prefersReducedMotion: () => mocks.reduceMotion,
}));

import {
  LocaleSwitchCurtain,
  localeSwitchCurtainExpandMs,
  useLocaleSwitchCurtain,
} from "./LocaleSwitchCurtain";

function getCurtain() {
  return document.querySelector("[data-locale-switch-curtain]");
}

beforeEach(() => {
  mocks.reduceMotion = false;
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe("LocaleSwitchCurtain", () => {
  it("显示要切换到的语言名，扩散结束时通知盖满", () => {
    const onCovered = vi.fn();
    render(
      <LocaleSwitchCurtain
        locale="ja"
        onCovered={onCovered}
        origin={{ x: 10, y: 20 }}
      />,
    );

    expect(screen.getByText("日本語")).toHaveAttribute("lang", "ja");
    expect(
      (getCurtain() as HTMLElement).style.getPropertyValue("--curtain-x"),
    ).toBe("10px");

    act(() => vi.advanceTimersByTime(localeSwitchCurtainExpandMs - 1));
    expect(onCovered).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onCovered).toHaveBeenCalledOnce();
  });

  it("减弱动态效果时不播放扩散，立即算盖满", () => {
    mocks.reduceMotion = true;
    const onCovered = vi.fn();
    render(
      <LocaleSwitchCurtain
        locale="en"
        onCovered={onCovered}
        origin={{ x: 0, y: 0 }}
      />,
    );

    act(() => vi.advanceTimersByTime(0));
    expect(onCovered).toHaveBeenCalledOnce();
  });
});

describe("useLocaleSwitchCurtain", () => {
  it("open 在盖满后完成，close 收起幕布", async () => {
    const { result } = renderHook(() => useLocaleSwitchCurtain());
    const { rerender } = render(<>{result.current.curtain}</>);
    expect(getCurtain()).toBeNull();

    let covered = false;
    act(() => {
      void result.current.open("en", { x: 1, y: 1 }).then(() => {
        covered = true;
      });
    });
    rerender(<>{result.current.curtain}</>);
    expect(screen.getByText("English")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(localeSwitchCurtainExpandMs);
    });
    expect(covered).toBe(true);

    act(() => result.current.close());
    rerender(<>{result.current.curtain}</>);
    expect(getCurtain()).toBeNull();
  });
});
