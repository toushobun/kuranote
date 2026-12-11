import { afterEach, describe, expect, it, vi } from "vitest";
import { suppressPressClick } from "./suppressPressClick";

describe("suppressPressClick", () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  function clickTarget() {
    const button = document.createElement("button");
    const onClick = vi.fn();
    button.addEventListener("click", onClick);
    document.body.append(button);
    return { button, onClick };
  }

  it("吞掉本次按压抬起后的 click，之后的 click 正常", () => {
    const { button, onClick } = clickTarget();
    suppressPressClick();
    window.dispatchEvent(new Event("pointerup"));
    button.click();
    expect(onClick).not.toHaveBeenCalled();
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("抬起后迟迟没有 click 就不再拦截", () => {
    vi.useFakeTimers();
    const { button, onClick } = clickTarget();
    suppressPressClick();
    window.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(400);
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("按压被取消（变成滑动）时不拦截后续 click", () => {
    const { button, onClick } = clickTarget();
    suppressPressClick();
    window.dispatchEvent(new Event("pointercancel"));
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
