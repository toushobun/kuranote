import { describe, expect, it, vi } from "vitest";

import {
  createFeedbackStack,
  feedbackStackGapPx,
  feedbackStackMaxVisible,
} from "./feedbackStack";

describe("createFeedbackStack", () => {
  it("新的提示条在最下面，旧的按新提示条的高度往上让", () => {
    const stack = createFeedbackStack();
    const first = stack.register(vi.fn());
    const second = stack.register(vi.fn());
    const third = stack.register(vi.fn());
    stack.setHeight(first, 60);
    stack.setHeight(second, 72);
    stack.setHeight(third, 60);

    expect(stack.offsetOf(third)).toBe(0);
    expect(stack.offsetOf(second)).toBe(60 + feedbackStackGapPx);
    expect(stack.offsetOf(first)).toBe(60 + 72 + feedbackStackGapPx * 2);
  });

  it("中间一条收起后，上面的往下回落", () => {
    const stack = createFeedbackStack();
    const first = stack.register(vi.fn());
    const second = stack.register(vi.fn());
    stack.setHeight(first, 60);
    stack.setHeight(second, 72);

    stack.unregister(second);

    expect(stack.offsetOf(first)).toBe(0);
    expect(stack.offsetOf(second)).toBeNull();
  });

  it(`超过 ${feedbackStackMaxVisible} 条时最早的一条提前收起`, () => {
    const stack = createFeedbackStack();
    const closeOldest = vi.fn();
    const closeOthers = vi.fn();
    stack.register(closeOldest);
    for (let index = 1; index < feedbackStackMaxVisible; index += 1) {
      stack.register(closeOthers);
    }
    expect(closeOldest).not.toHaveBeenCalled();

    stack.register(closeOthers);

    expect(closeOldest).toHaveBeenCalledTimes(1);
    expect(closeOthers).not.toHaveBeenCalled();
  });

  it("高度没变时不通知订阅者", () => {
    const stack = createFeedbackStack();
    const id = stack.register(vi.fn());
    const listener = vi.fn();
    stack.subscribe(listener);

    stack.setHeight(id, 60);
    stack.setHeight(id, 60);

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
