import { describe, expect, it } from "vitest";

import { dueDateTransactionAt, timeIn, todayIn } from "./recurringClock";

describe("recurringClock", () => {
  it("按节假日国家的时区算今天", () => {
    const now = new Date("2026-12-22T15:30:00Z");
    expect(todayIn("jp", now)).toBe("2026-12-23");
    expect(todayIn("cn", now)).toBe("2026-12-22");
    expect(timeIn("jp", now)).toBe("00:30");
    expect(timeIn("cn", now)).toBe("23:30");
  });

  it("记账时间是到期日当地的指定时刻", () => {
    expect(dueDateTransactionAt("jp", "2026-12-28")).toBe(
      "2026-12-28T00:00:00+09:00",
    );
    expect(dueDateTransactionAt("cn", "2026-12-28", "12:00")).toBe(
      "2026-12-28T12:00:00+08:00",
    );
  });
});
