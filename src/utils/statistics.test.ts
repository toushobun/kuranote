import { describe, expect, it } from "vitest";

import {
  buildDailyChartAxis,
  buildShareSlices,
  calculateDailyAverage,
  calculateMonthOverMonthPercent,
  calculateSharePercent,
  findPeakDayIndex,
  formatCompactAxisAmount,
} from "utils/statistics";

const rankItem = (id: string, amount: number) => ({
  amount: String(amount),
  id,
  name: id,
  transactionCount: 1,
});

describe("calculateMonthOverMonthPercent", () => {
  it("按上个月计算增减百分比", () => {
    expect(calculateMonthOverMonthPercent("92000", "100000")).toBe(-8);
    expect(calculateMonthOverMonthPercent("112000", "100000")).toBe(12);
    expect(calculateMonthOverMonthPercent("100000", "100000")).toBe(0);
  });

  it("上个月没有金额时不比较", () => {
    expect(calculateMonthOverMonthPercent("5000", "0")).toBeNull();
  });
});

describe("calculateDailyAverage", () => {
  it("按已经过去的天数计算日均", () => {
    expect(calculateDailyAverage("3000", 15)).toBe(200);
  });

  it("未来的月份没有日均", () => {
    expect(calculateDailyAverage("0", 0)).toBeNull();
  });
});

describe("calculateSharePercent", () => {
  it("四舍五入并限制在 0～100", () => {
    expect(calculateSharePercent(1, 3)).toBe(33);
    expect(calculateSharePercent(5, 4)).toBe(100);
    expect(calculateSharePercent(5, 0)).toBe(0);
  });
});

describe("buildDailyChartAxis", () => {
  it("最大值向上取整齐的刻度，共 3 格", () => {
    expect(buildDailyChartAxis([1200, 26800, 900])).toEqual({
      max: 30000,
      ticks: [0, 10000, 20000, 30000],
    });
    expect(buildDailyChartAxis([4100])).toEqual({
      max: 6000,
      ticks: [0, 2000, 4000, 6000],
    });
  });

  it("没有金额时不画刻度", () => {
    expect(buildDailyChartAxis([0, 0])).toEqual({ max: 0, ticks: [] });
  });
});

describe("findPeakDayIndex", () => {
  it("返回金额最大的第一天", () => {
    expect(findPeakDayIndex([0, 300, 500, 500])).toBe(2);
    expect(findPeakDayIndex([0, 0])).toBe(-1);
  });
});

describe("buildShareSlices", () => {
  it("超过 6 个分类时前 5 个单独显示，其余合并为其他", () => {
    const slices = buildShareSlices(
      [50, 20, 10, 8, 6, 4, 2].map((amount, index) =>
        rankItem(`c${index}`, amount),
      ),
      "其他",
    );

    expect(slices.map((slice) => [slice.name, slice.percent])).toEqual([
      ["c0", 50],
      ["c1", 20],
      ["c2", 10],
      ["c3", 8],
      ["c4", 6],
      ["其他", 6],
    ]);
    expect(slices.at(-1)?.isOther).toBe(true);
  });

  it("正好 6 个分类时全部单独显示", () => {
    const slices = buildShareSlices(
      [1, 1, 1, 1, 1, 1].map((amount, index) => rankItem(`c${index}`, amount)),
      "其他",
    );

    expect(slices).toHaveLength(6);
    expect(slices.some((slice) => slice.isOther)).toBe(false);
  });
});

describe("formatCompactAxisAmount", () => {
  it("万以上用简短写法", () => {
    expect(formatCompactAxisAmount(20000)).toBe("2万");
    expect(formatCompactAxisAmount(5000)).toBe("5000");
  });
});
