import { describe, expect, it } from "vitest";

import { weekdayLabel, weekdayLabels } from "./weekday";

describe("weekday", () => {
  it("按 Date#getDay() 取星期名", () => {
    expect(weekdayLabel(0)).toBe("周日");
    expect(weekdayLabel(6)).toBe("周六");
  });

  it("超出范围时报错", () => {
    expect(() => weekdayLabel(7)).toThrow(RangeError);
  });

  it("按周日到周六列出", () => {
    expect(weekdayLabels()).toEqual([
      "周日",
      "周一",
      "周二",
      "周三",
      "周四",
      "周五",
      "周六",
    ]);
  });
});
