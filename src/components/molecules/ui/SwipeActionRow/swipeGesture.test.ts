import { describe, expect, it } from "vitest";

import {
  canStartSwipe,
  isSwipeIntent,
  shouldStayOpen,
  swipeLayout,
  swipeOpenDistance,
} from "./swipeGesture";

describe("swipeGesture", () => {
  it("按钮个数乘以按钮宽度就是打开时的距离", () => {
    expect(swipeOpenDistance(2)).toBe(152);
  });

  it("从屏幕左缘附近开始的手势留给系统返回", () => {
    expect(canStartSwipe(10)).toBe(false);
    expect(canStartSwipe(24)).toBe(true);
  });

  it("关着的行只认向左，斜着滑也算，竖着滑不算", () => {
    expect(isSwipeIntent({ dx: 20, dy: 0, open: false })).toBe(false);
    expect(isSwipeIntent({ dx: -20, dy: 20, open: false })).toBe(true);
    expect(isSwipeIntent({ dx: -10, dy: 20, open: false })).toBe(false);
  });

  it("开着的行往右拉也算左滑手势（往回收）", () => {
    expect(isSwipeIntent({ dx: 20, dy: 5, open: true })).toBe(true);
  });

  it("没拉满时行跟手，按钮宽度等于露出的部分", () => {
    expect(swipeLayout(-60, 152)).toEqual({
      actionsWidth: 60,
      rowOffset: -60,
      stretched: false,
    });
    expect(swipeLayout(30, 152)).toEqual({
      actionsWidth: 0,
      rowOffset: 0,
      stretched: false,
    });
  });

  it("拉满后行停住，按钮带阻力变宽", () => {
    expect(swipeLayout(-252, 152)).toEqual({
      actionsWidth: 202,
      rowOffset: -152,
      stretched: true,
    });
  });

  it("松手时拉出超过一半才停在打开状态", () => {
    expect(shouldStayOpen(-80, 152)).toBe(true);
    expect(shouldStayOpen(-70, 152)).toBe(false);
  });
});
