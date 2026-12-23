import { describe, expect, it } from "vitest";

import { dueDateTransactionAt, todayIn } from "./recurringClock";

describe("recurringClock", () => {
  it("按节假日国家的时区算今天", () => {
    const now = new Date("2026-12-22T15:30:00Z");
    expect(todayIn("jp", now)).toBe("2026-12-23");
    expect(todayIn("cn", now)).toBe("2026-12-22");
  });

  it("记账时间是到期日当地 0 点", () => {
    expect(dueDateTransactionAt("jp", "2026-12-28")).toBe(
      "2026-12-28T00:00:00+09:00",
    );
    expect(dueDateTransactionAt("cn", "2026-12-28")).toBe(
      "2026-12-28T00:00:00+08:00",
    );
  });
});
