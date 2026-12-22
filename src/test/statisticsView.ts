import type { StatisticsFlowView, StatisticsViewData } from "types/statistics";

/** 统计页测试 / Story 共用的数据：2026 年 12 月，今天是 22 日。 */
const dayCount = 31;

function dailyAmounts(values: Record<number, number>) {
  return Array.from({ length: dayCount }, (_, index) =>
    String(values[index + 1] ?? 0),
  );
}

const emptyFlow: StatisticsFlowView = {
  categoryRanking: [],
  dailyAmounts: dailyAmounts({}),
  merchantRanking: [],
  previousTotal: "0",
};

export const statisticsViewFixture: StatisticsViewData = {
  elapsedDayCount: 22,
  expense: {
    categoryRanking: [
      {
        amount: "68400",
        iconName: "groceries",
        id: "c1",
        name: "买菜",
        parentName: "食费",
        transactionCount: 23,
      },
      {
        amount: "45200",
        iconName: "apartment",
        id: "c2",
        name: "房租",
        parentName: "住房",
        transactionCount: 1,
      },
      {
        amount: "28600",
        iconName: "dining",
        id: "c3",
        name: "外食",
        parentName: "食费",
        transactionCount: 9,
      },
      {
        amount: "15300",
        iconName: "electricity",
        id: "c4",
        name: "电费",
        parentName: "水电煤",
        transactionCount: 2,
      },
      {
        amount: "12800",
        iconName: "bus",
        id: "c5",
        name: "公交地铁",
        parentName: "交通",
        transactionCount: 14,
      },
      {
        amount: "9700",
        iconName: "cosmetics",
        id: "c6",
        name: "化妆品",
        parentName: "日用",
        transactionCount: 3,
      },
      {
        amount: "9000",
        iconName: "coffee",
        id: "c7",
        name: "咖啡",
        parentName: "食费",
        transactionCount: 6,
      },
    ],
    dailyAmounts: dailyAmounts({
      1: 9200,
      2: 6500,
      3: 13400,
      4: 11000,
      5: 7600,
      6: 9800,
      7: 13800,
      8: 18500,
      9: 26800,
      10: 11600,
      11: 9800,
      12: 7400,
      13: 13300,
      14: 14400,
      15: 16300,
      16: 13300,
      17: 7600,
      18: 10200,
      19: 10800,
      20: 7400,
      21: 9000,
      22: 14300,
    }),
    merchantRanking: [
      {
        amount: "52300",
        iconUrl: null,
        id: "m1",
        name: "业务超市",
        transactionCount: 12,
      },
      {
        amount: "45200",
        iconUrl: null,
        id: "m2",
        name: "房东",
        transactionCount: 1,
      },
      {
        amount: "16100",
        iconUrl: null,
        id: "m3",
        name: "全家便利店",
        transactionCount: 11,
      },
    ],
    previousTotal: "205400",
  },
  income: {
    categoryRanking: [
      {
        amount: "300000",
        iconName: "income",
        id: "i1",
        name: "工资",
        parentName: null,
        transactionCount: 1,
      },
      {
        amount: "20000",
        iconName: "bonus",
        id: "i2",
        name: "副业",
        parentName: null,
        transactionCount: 2,
      },
    ],
    dailyAmounts: dailyAmounts({ 10: 20000, 20: 300000 }),
    merchantRanking: [
      {
        amount: "300000",
        iconUrl: null,
        id: "m9",
        name: "公司",
        transactionCount: 1,
      },
    ],
    previousTotal: "320000",
  },
  month: "2026-12",
  monthLabel: "2026年12月",
  nextMonth: "2027-01",
  previousMonth: "2026-11",
  summary: {
    balance: "131000",
    currency: "JPY",
    expense: "189000",
    income: "320000",
  },
};

export const emptyStatisticsViewFixture: StatisticsViewData = {
  ...statisticsViewFixture,
  expense: emptyFlow,
  income: emptyFlow,
  summary: { balance: "0", currency: "JPY", expense: "0", income: "0" },
};
