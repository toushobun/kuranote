import { describe, expect, it } from "vitest";
import {
  getSheetDragOffset,
  getSheetDragVelocity,
  shouldDismissSheet,
} from "./bottomSheetDrag";

describe("bottomSheetDrag", () => {
  it("超过高度四分之一或向下速度阈值时关闭", () => {
    expect(shouldDismissSheet(100, 400, 0.5)).toBe(false);
    expect(shouldDismissSheet(101, 400, 0)).toBe(true);
    expect(shouldDismissSheet(20, 400, 0.51)).toBe(true);
    expect(shouldDismissSheet(-20, 400, 1)).toBe(false);
  });

  it("向上拖动有阻力且不超过24像素", () => {
    expect(getSheetDragOffset(30)).toBe(30);
    expect(getSheetDragOffset(-12)).toBeGreaterThan(-12);
    expect(getSheetDragOffset(-1000)).toBeGreaterThanOrEqual(-24);
  });

  it("仅根据最近的运动计算松手速度", () => {
    const samples = [
      { y: 0, time: 0 },
      { y: 30, time: 100 },
    ];
    expect(getSheetDragVelocity(samples, 60, 150)).toBe(0.6);
    expect(getSheetDragVelocity(samples, 30, 250)).toBe(0);
  });
});
