import { buildTransactionGroupSummaryPage } from "internal/transaction/util/transactionGroupBuilder";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import { createTransactionDashboardQueryService } from "internal/transaction/service/transactionDashboardQueryService";
import {
  createMonthlyAmountItems,
  expectedMonthlyAmountSummary,
  monthlyAmountCategories,
  monthlyRecordAmountCases,
} from "utils/transactionRecordAmounts.testUtils";
import { vi } from "vitest";
import { describe, expect, it } from "vitest";

import { buildStatisticsViewData } from "internal/statistics/service/read/statisticsView";
import { describeAcrossDefaultLocales } from "test/defaultCollationLocale";

const records = [
  { id: "expense-1", merchant_id: "merchant-super", type: "normal" as const },
  { id: "expense-2", merchant_id: "merchant-cafe", type: "normal" as const },
  { id: "expense-3", merchant_id: "merchant-missing", type: "normal" as const },
  { id: "income-1", merchant_id: "merchant-company", type: "normal" as const },
].map((record) => ({
  ...record,
  ledger_rate: 1,
}));

const items = [
  {
    amount: "1000",
    category_id: "category-food",
    transaction_record_id: "expense-1",
  },
  {
    amount: "600",
    category_id: "category-daily",
    transaction_record_id: "expense-1",
  },
  {
    amount: "1500",
    category_id: "category-food",
    transaction_record_id: "expense-2",
  },
  { amount: "300", category_id: null, transaction_record_id: "expense-3" },
  {
    amount: "250000",
    category_id: "category-salary",
    transaction_record_id: "income-1",
  },
  {
    amount: "999",
    category_id: "category-food",
    transaction_record_id: "missing-record",
  },
  {
    amount: "invalid",
    category_id: "category-food",
    transaction_record_id: "expense-2",
  },
];

const merchants = [
  { id: "merchant-super", name: "超市" },
  { id: "merchant-cafe", name: "咖啡店" },
  { id: "merchant-company", name: "公司" },
];

const categories = [
  {
    id: "category-parent-food",
    name: "食费",
    parent_id: null,
    type: "expense" as const,
  },
  {
    icon_name: "dining",
    id: "category-food",
    name: "外食",
    parent_id: "category-parent-food",
    type: "expense" as const,
  },
  {
    icon_name: "toiletries",
    id: "category-daily",
    name: "日用品",
    parent_id: null,
    type: "expense" as const,
  },
  {
    id: "category-salary",
    name: "工资",
    parent_id: null,
    type: "income" as const,
  },
];

describeAcrossDefaultLocales("支出排行榜的同额排序", () => {
  it("金额与笔数都相同时按固定 locale 的名称排序", () => {
    const names = ["Alpha", "妻子", "奶奶"];
    const view = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items: names.map((name) => ({
        amount: "100",
        category_id: "category-daily",
        transaction_record_id: name,
      })),
      ledgerName: "家庭账本",
      merchants: names.map((name) => ({ id: name, name })),
      month: "2026-06",
      records: names.map((name) => ({
        id: name,
        ledger_rate: 1,
        merchant_id: name,
        type: "normal" as const,
      })),
    });

    expect(view.merchantExpenseRanking.map((rank) => rank.name)).toEqual([
      "奶奶",
      "妻子",
      "Alpha",
    ]);
  });
});

describe("buildStatisticsViewData", () => {
  it("按月份交易生成基础汇总和支出排行榜", () => {
    const view = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items,
      ledgerName: "家庭账本",
      merchants,
      month: "2026-06",
      records,
    });

    expect(view).toMatchObject({
      ledgerName: "家庭账本",
      month: "2026-06",
      monthLabel: "2026年6月",
      nextMonth: "2026-07",
      previousMonth: "2026-05",
      summary: {
        balance: "246900",
        currency: "JPY",
        expense: "3100",
        income: "250000",
      },
    });
    expect(view.merchantExpenseRanking).toEqual([
      {
        amount: "1600",
        id: "merchant-super",
        name: "超市",
        transactionCount: 1,
      },
      {
        amount: "1500",
        id: "merchant-cafe",
        name: "咖啡店",
        transactionCount: 1,
      },
    ]);
    expect(view.categoryExpenseRanking).toEqual([
      {
        amount: "2500",
        iconName: "dining",
        id: "category-food",
        name: "食费 / 外食",
        transactionCount: 2,
      },
      {
        amount: "600",
        iconName: "toiletries",
        id: "category-daily",
        name: "日用品",
        transactionCount: 1,
      },
    ]);
  });

  it("没有手续费的跨币种转账无需汇率，不计支出也不显示缺失汇率", () => {
    const view = buildStatisticsViewData({
      categories: [],
      currency: "JPY",
      items: [
        { amount: "100", category_id: null, transaction_record_id: "transfer" },
        {
          amount: "2000",
          category_id: null,
          transaction_record_id: "transfer",
        },
      ],
      ledgerName: "家庭账本",
      merchants: [],
      month: "2026-11",
      records: [
        {
          id: "transfer",
          merchant_id: null,
          ledger_rate: null,
          type: "transfer",
        },
      ],
    });
    expect(view.summary).toEqual({
      balance: "0",
      currency: "JPY",
      expense: "0",
      income: "0",
    });
  });

  it("转账本金不计收支，手续费以转出币种汇率折算到支出与分类", () => {
    const view = buildStatisticsViewData({
      categories: [
        {
          icon_name: "transfer-fee",
          id: "fee",
          name: "手续费",
          parent_id: null,
          type: "expense",
        },
      ],
      currency: "JPY",
      items: [
        { amount: "100", category_id: null, transaction_record_id: "transfer" },
        {
          amount: "2000",
          category_id: null,
          transaction_record_id: "transfer",
        },
        { amount: "3", category_id: "fee", transaction_record_id: "transfer" },
      ],
      ledgerName: "家庭账本",
      merchants: [],
      month: "2026-11",
      records: [
        {
          id: "transfer",
          merchant_id: null,
          ledger_rate: 20,
          type: "transfer",
        },
      ],
    });
    expect(view.summary).toMatchObject({
      balance: "-60",
      expense: "60",
      income: "0",
    });
    expect(view.categoryExpenseRanking).toEqual([
      {
        amount: "60",
        iconName: "transfer-fee",
        id: "fee",
        name: "手续费",
        transactionCount: 1,
      },
    ]);
  });

  it("同一商家多笔记录只累计净支出的金额与笔数", () => {
    const view = buildStatisticsViewData({
      categories: monthlyAmountCategories,
      currency: "JPY",
      items: monthlyRecordAmountCases.flatMap((testCase, index) =>
        createMonthlyAmountItems(testCase).map((item) => ({
          ...item,
          transaction_record_id: `record-${index}`,
        })),
      ),
      ledgerName: "家庭账本",
      merchants: [{ id: "merchant", name: "商家" }],
      month: "2026-10",
      records: monthlyRecordAmountCases.map((_, index) => ({
        id: `record-${index}`,
        ledger_rate: 1,
        merchant_id: "merchant",
        type: "normal",
      })),
    });
    expect(view.merchantExpenseRanking).toEqual([
      { id: "merchant", name: "商家", amount: "18000", transactionCount: 5 },
    ]);
  });

  it("没有交易数据时返回空汇总", () => {
    const view = buildStatisticsViewData({
      categories: [],
      currency: "JPY",
      items: [],
      ledgerName: "家庭账本",
      merchants: [],
      month: "2026-07",
      records: [],
    });

    expect(view.summary).toEqual({
      balance: "0",
      currency: "JPY",
      expense: "0",
      income: "0",
    });
    expect(view.merchantExpenseRanking).toEqual([]);
    expect(view.categoryExpenseRanking).toEqual([]);
  });

  it("退款金额从月度支出汇总和排行榜中扣除", () => {
    const view = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items: [
        {
          amount: "1200",
          business_net_amount: "300",
          category_id: "category-food",
          transaction_record_id: "expense-1",
        },
        {
          amount: "300",
          category_id: "category-daily",
          transaction_record_id: "expense-1",
        },
      ],
      ledgerName: "家庭账本",
      merchants,
      month: "2026-06",
      records,
    });

    expect(view.summary).toMatchObject({
      balance: "-600",
      expense: "600",
      income: "0",
    });
    expect(view.merchantExpenseRanking).toEqual([
      {
        amount: "600",
        id: "merchant-super",
        name: "超市",
        transactionCount: 1,
      },
    ]);
    expect(view.categoryExpenseRanking).toHaveLength(2);
    expect(view.categoryExpenseRanking).toEqual(
      expect.arrayContaining([
        {
          amount: "300",
          iconName: "toiletries",
          id: "category-daily",
          name: categories[2].name,
          transactionCount: 1,
        },
        {
          amount: "300",
          iconName: "dining",
          id: "category-food",
          name: `${categories[0].name} / ${categories[1].name}`,
          transactionCount: 1,
        },
      ]),
    );
  });

  it("全额退款支出不生成零金额排行榜条目", () => {
    const view = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items: [
        {
          amount: "1200",
          business_net_amount: "0",
          category_id: "category-food",
          transaction_record_id: "expense-1",
        },
      ],
      ledgerName: "家庭账本",
      merchants,
      month: "2026-06",
      records,
    });

    expect(view.summary).toMatchObject({
      balance: "0",
      expense: "0",
      income: "0",
    });
    expect(view.merchantExpenseRanking).toEqual([]);
    expect(view.categoryExpenseRanking).toEqual([]);
  });

  it("跨月报销不重复计入支出和收入", () => {
    const expenseMonth = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items: [
        {
          amount: "1200",
          business_net_amount: "0",
          category_id: "category-food",
          transaction_record_id: "expense-1",
        },
      ],
      ledgerName: "家庭账本",
      merchants,
      month: "2026-06",
      records,
    });
    const reimbursementMonth = buildStatisticsViewData({
      categories,
      currency: "JPY",
      items: [
        {
          amount: "1200",
          business_net_amount: "0",
          category_id: "category-salary",
          transaction_record_id: "income-1",
        },
      ],
      ledgerName: "家庭账本",
      merchants,
      month: "2026-07",
      records,
    });

    expect(expenseMonth.summary).toMatchObject({
      balance: "0",
      expense: "0",
      income: "0",
    });
    expect(expenseMonth.merchantExpenseRanking).toEqual([]);
    expect(expenseMonth.categoryExpenseRanking).toEqual([]);
    expect(reimbursementMonth.summary).toMatchObject({
      balance: "0",
      expense: "0",
      income: "0",
    });
  });

  describe("Issue #605 核销结余统计", () => {
    it("超额报销按收入明细分类统计，普通支出仍进入支出桶", () => {
      const view = buildStatisticsViewData({
        categories: [
          {
            id: "expense-category",
            name: "餐饮",
            parent_id: null,
            type: "expense",
          },
          {
            id: "income-category",
            name: "报销收入",
            parent_id: null,
            type: "income",
          },
        ],
        currency: "JPY",
        items: [
          {
            amount: "100",
            business_net_amount: "0",
            category_id: "expense-category",
            has_refund_link: false,
            has_reimbursement_link: true,
            transaction_record_id: "surplus-expense",
          },
          {
            amount: "30",
            category_id: "expense-category",
            has_refund_link: false,
            has_reimbursement_link: false,
            transaction_record_id: "regular-expense",
          },
          {
            amount: "150",
            business_net_amount: "50",
            category_id: "income-category",
            has_refund_link: false,
            has_reimbursement_link: true,
            transaction_record_id: "offset-income",
          },
        ],
        ledgerName: "家庭账本",
        merchants: [
          { id: "merchant-surplus", name: "返利商家" },
          { id: "merchant-regular", name: "普通商家" },
        ],
        month: "2026-08",
        records: [
          {
            id: "surplus-expense",
            ledger_rate: 1,
            merchant_id: "merchant-surplus",
            type: "normal",
          },
          {
            id: "regular-expense",
            ledger_rate: 1,
            merchant_id: "merchant-regular",
            type: "normal",
          },
          {
            id: "offset-income",
            ledger_rate: 1,
            merchant_id: null,
            type: "normal",
          },
        ],
      });

      expect(view.summary).toMatchObject({
        balance: "20",
        expense: "30",
        income: "50",
      });
      expect(view.merchantExpenseRanking).toEqual([
        {
          amount: "30",
          id: "merchant-regular",
          name: "普通商家",
          transactionCount: 1,
        },
      ]);
      expect(view.categoryExpenseRanking).toEqual([
        {
          amount: "30",
          iconName: null,
          id: "expense-category",
          name: "餐饮",
          transactionCount: 1,
        },
      ]);
    });

    it("超额退款按退款收入分类及时间统计，不进入原支出分类", () => {
      const view = buildStatisticsViewData({
        categories: [
          {
            id: "expense-category",
            name: "购物",
            parent_id: null,
            type: "expense",
          },
          {
            id: "refund-income-category",
            name: "退款收入",
            parent_id: null,
            type: "income",
          },
        ],
        currency: "JPY",
        items: [
          {
            amount: "100",
            business_net_amount: "0",
            category_id: "expense-category",
            has_refund_link: true,
            has_reimbursement_link: false,
            transaction_record_id: "refund-surplus-expense",
          },
          {
            amount: "125",
            business_net_amount: "25",
            category_id: "refund-income-category",
            transaction_record_id: "refund-surplus-income",
          },
        ],
        ledgerName: "家庭账本",
        merchants: [{ id: "merchant-refund", name: "退款商家" }],
        month: "2026-08",
        records: [
          {
            id: "refund-surplus-expense",
            ledger_rate: 1,
            merchant_id: "merchant-refund",
            type: "normal",
          },
          {
            id: "refund-surplus-income",
            ledger_rate: 1,
            merchant_id: null,
            type: "normal",
          },
        ],
      });

      expect(view.summary).toMatchObject({
        balance: "25",
        expense: "0",
        income: "25",
      });
      expect(view.merchantExpenseRanking).toEqual([]);
      expect(view.categoryExpenseRanking).toEqual([]);
    });

    it("退款与报销混合时分别由收入明细承接超额", () => {
      const view = buildStatisticsViewData({
        categories: [
          {
            id: "expense-category",
            name: "购物",
            parent_id: null,
            type: "expense",
          },
          {
            id: "income-category",
            name: "其他收入",
            parent_id: null,
            type: "income",
          },
        ],
        currency: "JPY",
        items: [
          {
            amount: "100",
            business_net_amount: "0",
            category_id: "expense-category",
            has_refund_link: true,
            has_reimbursement_link: true,
            transaction_record_id: "combined-surplus-expense",
          },
          {
            amount: "80",
            business_net_amount: "0",
            category_id: "income-category",
            has_refund_link: true,
            has_reimbursement_link: false,
            transaction_record_id: "refund-income",
          },
          {
            amount: "70",
            business_net_amount: "50",
            category_id: "income-category",
            has_refund_link: false,
            has_reimbursement_link: true,
            transaction_record_id: "reimbursement-income",
          },
        ],
        ledgerName: "家庭账本",
        merchants: [{ id: "merchant-combined", name: "组合核销商家" }],
        month: "2026-08",
        records: [
          {
            id: "combined-surplus-expense",
            ledger_rate: 1,
            merchant_id: "merchant-combined",
            type: "normal",
          },
          {
            id: "refund-income",
            ledger_rate: 1,
            merchant_id: null,
            type: "normal",
          },
          {
            id: "reimbursement-income",
            ledger_rate: 1,
            merchant_id: null,
            type: "normal",
          },
        ],
      });

      expect(view.summary).toMatchObject({
        balance: "50",
        expense: "0",
        income: "50",
      });
      expect(view.merchantExpenseRanking).toEqual([]);
      expect(view.categoryExpenseRanking).toEqual([]);
    });
  });
});

describe("Issue #917 月度口径一致性", () => {
  it.each(monthlyRecordAmountCases)(
    "$name：统计页、交易时间分组与 Dashboard 一致",
    async (testCase) => {
      const items = createMonthlyAmountItems(testCase);
      const records = [
        {
          id: "record",
          type: "normal" as const,
          ledger_rate: 1,
          record_currency: null,
          merchant_id: "merchant",
          created_by: "user",
          created_at: "2026-10-10T01:00:00Z",
          transaction_at: "2026-10-10T01:00:00Z",
          note: null,
        },
      ];
      const expected = expectedMonthlyAmountSummary(testCase.net);
      const statistics = buildStatisticsViewData({
        categories: monthlyAmountCategories,
        currency: "JPY",
        items,
        ledgerName: "账本",
        merchants: [{ id: "merchant", name: "商家" }],
        month: "2026-10",
        records,
      });
      expect(statistics.summary).toEqual(expected);
      // 分类排行保留支出明细业务净额，不分摊同笔收入。
      expect(
        statistics.categoryExpenseRanking.reduce(
          (sum, item) => sum + Number(item.amount),
          0,
        ),
      ).toBe(Math.max(0, Number(testCase.expenseNet ?? testCase.expense)));
      expect(statistics.merchantExpenseRanking).toEqual(
        testCase.net < 0
          ? [
              {
                id: "merchant",
                name: "商家",
                amount: expected.expense,
                transactionCount: 1,
              },
            ]
          : [],
      );
      for (const groupBy of [
        "month",
        "day",
        "week",
        "year",
        "merchant",
      ] as const) {
        const grouped = buildTransactionGroupSummaryPage({
          accounts: [],
          categories: monthlyAmountCategories,
          currency: "JPY",
          holderIdsByAccountId: new Map(),
          filters: defaultTransactionFilters,
          groupBy,
          items,
          merchants: [],
          offset: 0,
          pageSize: 20,
          payments: [],
          records,
          recorders: [],
        });
        expect(grouped.groups[0].summary).toEqual(expected);
        if (groupBy === "merchant") {
          expect(statistics.merchantExpenseRanking[0]?.amount ?? "0").toBe(
            grouped.groups[0].summary.expense,
          );
        }
      }
      const currentLedger = {
        id: "ledger",
        name: "账本",
        baseCurrency: "JPY",
        currentUserRole: "owner" as const,
      };
      const service = createTransactionDashboardQueryService({
        accountQueryService: {} as never,
        categoryQueryService: {} as never,
        merchantQueryService: {} as never,
        currentUserId: "user",
        ledgerAccessService: {
          getActiveMemberRole: vi.fn().mockResolvedValue("owner"),
        },
        transactionRepository: {
          loadDashboardMonthSource: vi.fn().mockResolvedValue({
            categories: monthlyAmountCategories,
            items,
            records: [{ id: "record", ledger_rate: 1 }],
          }),
          listRecords: vi.fn().mockResolvedValue([]),
          loadDashboardRecentlyUsedAccountIds: vi.fn().mockResolvedValue([]),
        } as never,
      });
      expect(
        (
          await service.getDashboardData({
            currentLedger,
            dateStart: "2026-10-01T00:00:00Z",
            dateEnd: "2026-11-01T00:00:00Z",
          })
        ).monthSummary,
      ).toEqual(expected);
    },
  );
});
