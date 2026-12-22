import { describe, expect, it } from "vitest";

import {
  detectDatePreset,
  formatDateRangeLabel,
  getDatePresetRange,
} from "./transactionFilterDates";

describe("transactionFilterDates（#1310）", () => {
  it("快捷选项按当前月份计算日期范围", () => {
    expect(getDatePresetRange("thisMonth", "2026-02")).toEqual({
      dateFrom: "2026-02-01",
      dateTo: "2026-02-28",
    });
    expect(getDatePresetRange("lastMonth", "2026-01")).toEqual({
      dateFrom: "2025-12-01",
      dateTo: "2025-12-31",
    });
    expect(getDatePresetRange("thisYear", "2026-06")).toEqual({
      dateFrom: "2026-01-01",
      dateTo: "2026-12-31",
    });
    expect(getDatePresetRange("all", "2026-06")).toEqual({
      dateFrom: undefined,
      dateTo: undefined,
    });
  });

  it("日期范围对应到快捷选项，对不上时是自定义", () => {
    expect(detectDatePreset({}, "2026-06")).toBe("all");
    expect(
      detectDatePreset(
        { dateFrom: "2026-05-01", dateTo: "2026-05-31" },
        "2026-06",
      ),
    ).toBe("lastMonth");
    expect(detectDatePreset({ dateFrom: "2026-05-01" }, "2026-06")).toBe(
      "custom",
    );
  });

  it("整月、整年显示为月份、年份，其余显示起止日期", () => {
    expect(
      formatDateRangeLabel({ dateFrom: "2026-12-01", dateTo: "2026-12-31" }),
    ).toBe("2026年12月");
    expect(
      formatDateRangeLabel({ dateFrom: "2026-01-01", dateTo: "2026-12-31" }),
    ).toBe("2026年");
    expect(
      formatDateRangeLabel({ dateFrom: "2026-10-01", dateTo: "2026-12-22" }),
    ).toBe("2026/10/01〜2026/12/22");
    expect(formatDateRangeLabel({ dateTo: "2026-12-22" })).toBe(
      "开始〜2026/12/22",
    );
  });
});
