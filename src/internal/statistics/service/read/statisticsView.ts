import { convertLedgerAmount } from "utils/exchangeRate";
import {
  addSignedAmount,
  calculateRecordNetAmount,
} from "utils/transactionRecordAmounts";
import { compareDisplayText, groupByKey } from "utils/collections";
import type { CategoryType } from "internal/category";
import type { TransactionRecordStorageType } from "internal/transaction";
import type {
  StatisticsAmountSummary,
  StatisticsFlowType,
  StatisticsFlowView,
  StatisticsRankItem,
  StatisticsViewData,
} from "internal/statistics/entity/statistics";
import {
  createTransactionAmountSummary,
  formatDateKey,
  formatMonthLabel,
  shiftMonth,
} from "utils/transactions";
import { translate } from "i18n/translate";

type StatisticsRecordInput = {
  id: string;
  merchant_id: string | null;
  ledger_rate: number | string | null;
  transaction_at: string;
  type: TransactionRecordStorageType;
};

type StatisticsItemInput = {
  amount: string;
  business_net_amount?: string;
  category_id: string | null;
  has_refund_link?: boolean;
  has_reimbursement_link?: boolean;
  transaction_record_id: string;
};

type StatisticsMerchantInput = {
  icon_url?: string | null;
  id: string;
  name: string;
};

type StatisticsCategoryInput = {
  icon_name?: string | null;
  id: string;
  name: string;
  parent_id: string | null;
  type: CategoryType;
};

type BuildStatisticsViewDataParams = {
  categories: StatisticsCategoryInput[];
  currency: string;
  items: StatisticsItemInput[];
  merchants: StatisticsMerchantInput[];
  month: string;
  /** 上个月的记录，只用于「比上月」的合计。 */
  previousRecords: StatisticsRecordInput[];
  records: StatisticsRecordInput[];
  /** 今天的日期（YYYY-MM-DD，按记录的时区） */
  todayDateKey: string;
};

type RankingAccumulator = Omit<
  StatisticsRankItem,
  "amount" | "transactionCount"
> & {
  amount: number;
  transactionIds: Set<string>;
};

type FlowAccumulator = {
  categoryRankingById: Map<string, RankingAccumulator>;
  dailyAmounts: number[];
  merchantRankingById: Map<string, RankingAccumulator>;
};

export function buildStatisticsViewData({
  categories,
  currency,
  items,
  merchants,
  month,
  previousRecords,
  records,
  todayDateKey,
}: BuildStatisticsViewDataParams): StatisticsViewData {
  const recordById = new Map(records.map((record) => [record.id, record]));
  const merchantById = new Map(
    merchants.map((merchant) => [merchant.id, merchant]),
  );
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const itemsByRecordId = groupByKey(
    items,
    (item) => item.transaction_record_id,
  );
  const dayCount = getDaysInMonth(month);
  const flows = {
    expense: createFlowAccumulator(dayCount),
    income: createFlowAccumulator(dayCount),
  } satisfies Record<StatisticsFlowType, FlowAccumulator>;

  const summary = summarizeRecords(
    records,
    itemsByRecordId,
    categoryById,
    currency,
    (record, convertedAmount) => {
      const flow = flows[convertedAmount < 0 ? "expense" : "income"];
      const amount = Math.abs(convertedAmount);
      const day = Number(formatDateKey(record.transaction_at).slice(8, 10));

      if (day >= 1 && day <= dayCount) flow.dailyAmounts[day - 1] += amount;
      if (!record.merchant_id) return;

      const merchant = merchantById.get(record.merchant_id);
      addRankingAmount(flow.merchantRankingById, {
        amount,
        iconUrl: merchant?.icon_url ?? null,
        id: record.merchant_id,
        name: merchant?.name ?? translate("fallbackNames.unspecifiedMerchant"),
        transactionId: record.id,
      });
    },
  );
  const previousSummary = summarizeRecords(
    previousRecords,
    itemsByRecordId,
    categoryById,
    currency,
  );

  // 分类排行按明细统计：同一记录同一分类的明细先合计，再按记录汇率换算。
  const categoryAmountByRecord = new Map<string, number>();

  for (const item of items) {
    const record = recordById.get(item.transaction_record_id);

    if (!record || (record.type !== "normal" && record.type !== "transfer"))
      continue;
    if (!item.category_id || !categoryById.has(item.category_id)) continue;

    const numericAmount = Number(item.business_net_amount ?? item.amount);
    if (!Number.isFinite(numericAmount)) continue;

    const key = `${record.id}:${item.category_id}`;
    categoryAmountByRecord.set(
      key,
      (categoryAmountByRecord.get(key) ?? 0) + numericAmount,
    );
  }
  for (const [key, amount] of categoryAmountByRecord) {
    const separator = key.lastIndexOf(":");
    const recordId = key.slice(0, separator);
    const categoryId = key.slice(separator + 1);
    const record = recordById.get(recordId);
    const category = categoryById.get(categoryId);
    if (!record || !category) continue;
    const converted = convertLedgerAmount(amount, record.ledger_rate);
    if (converted === null) continue;
    const parentCategory = category.parent_id
      ? categoryById.get(category.parent_id)
      : undefined;

    addRankingAmount(flows[category.type].categoryRankingById, {
      amount: converted,
      iconName: category.icon_name ?? null,
      id: categoryId,
      name: category.name,
      parentName: parentCategory?.name ?? null,
      transactionId: recordId,
    });
  }

  const toFlowView = (type: StatisticsFlowType): StatisticsFlowView => ({
    categoryRanking: toSortedRanking(flows[type].categoryRankingById),
    dailyAmounts: flows[type].dailyAmounts.map(String),
    merchantRanking: toSortedRanking(flows[type].merchantRankingById),
    previousTotal: previousSummary[type],
  });

  return {
    elapsedDayCount: getElapsedDayCount(month, todayDateKey, dayCount),
    expense: toFlowView("expense"),
    income: toFlowView("income"),
    month,
    monthLabel: formatMonthLabel(month),
    nextMonth: shiftMonth(month, 1),
    previousMonth: shiftMonth(month, -1),
    summary,
  };
}

/** 按记录净额累计收支；可换算的记录会把换算后的带符号金额交给 onRecordAmount。 */
function summarizeRecords(
  records: StatisticsRecordInput[],
  itemsByRecordId: Map<string, StatisticsItemInput[]>,
  categoryById: Map<string, StatisticsCategoryInput>,
  currency: string,
  onRecordAmount?: (
    record: StatisticsRecordInput,
    convertedAmount: number,
  ) => void,
): StatisticsAmountSummary {
  const summary = createTransactionAmountSummary(currency);

  for (const record of records) {
    if (record.type !== "normal" && record.type !== "transfer") continue;
    const recordItems = itemsByRecordId.get(record.id) ?? [];
    // 无手续费的转账本金不属于收支，也不需要查找其汇率。
    const hasFee = recordItems.some((item) => item.category_id !== null);
    if (record.type === "transfer" && !hasFee) continue;
    const netAmount = calculateRecordNetAmount(recordItems, categoryById);
    const convertedAmount = convertLedgerAmount(netAmount, record.ledger_rate);
    if (convertedAmount === null) {
      summary.missingRateCount = (summary.missingRateCount ?? 0) + 1;
      continue;
    }
    addSignedAmount(summary, convertedAmount);
    if (convertedAmount !== 0) onRecordAmount?.(record, convertedAmount);
  }

  return summary;
}

function createFlowAccumulator(dayCount: number): FlowAccumulator {
  return {
    categoryRankingById: new Map(),
    dailyAmounts: Array.from({ length: dayCount }, () => 0),
    merchantRankingById: new Map(),
  };
}

function addRankingAmount(
  rankingById: Map<string, RankingAccumulator>,
  {
    amount,
    transactionId,
    ...entry
  }: Omit<RankingAccumulator, "transactionIds"> & { transactionId: string },
) {
  if (!Number.isFinite(amount) || amount === 0) return;

  const ranking = rankingById.get(entry.id) ?? {
    ...entry,
    amount: 0,
    transactionIds: new Set<string>(),
  };

  ranking.amount += amount;
  ranking.transactionIds.add(transactionId);
  rankingById.set(entry.id, ranking);
}

function toSortedRanking(
  rankingById: Map<string, RankingAccumulator>,
): StatisticsRankItem[] {
  return [...rankingById.values()]
    .filter((ranking) => ranking.amount > 0)
    .map(({ amount, transactionIds, ...ranking }) => ({
      ...ranking,
      amount: String(amount),
      transactionCount: transactionIds.size,
    }))
    .sort((a, b) => {
      const amountDiff = Number(b.amount) - Number(a.amount);

      if (amountDiff !== 0) return amountDiff;

      const countDiff = b.transactionCount - a.transactionCount;

      if (countDiff !== 0) return countDiff;

      return compareDisplayText(a.name, b.name);
    });
}

function getDaysInMonth(month: string) {
  const [yearText, monthText] = month.split("-");

  return new Date(
    Date.UTC(Number(yearText), Number(monthText), 0),
  ).getUTCDate();
}

function getElapsedDayCount(
  month: string,
  todayDateKey: string,
  dayCount: number,
) {
  const todayMonth = todayDateKey.slice(0, 7);

  if (month < todayMonth) return dayCount;
  if (month > todayMonth) return 0;

  return Number(todayDateKey.slice(8, 10));
}
