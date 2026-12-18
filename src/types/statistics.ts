import type { TransactionAmountSummary } from "types/transactions";

export type StatisticsRankItem = {
  amount: string;
  /** 分类排行的分类图标 key（商家排行没有） */
  iconName?: string | null;
  id: string;
  name: string;
  transactionCount: number;
};

export type StatisticsViewData = {
  categoryExpenseRanking: StatisticsRankItem[];
  ledgerName: string;
  merchantExpenseRanking: StatisticsRankItem[];
  month: string;
  monthLabel: string;
  nextMonth: string;
  previousMonth: string;
  summary: TransactionAmountSummary;
};
