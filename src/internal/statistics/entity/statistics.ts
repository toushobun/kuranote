/** 统计页可以切换查看的收支方向。 */
export type StatisticsFlowType = "expense" | "income";

export type StatisticsRankItem = {
  amount: string;
  /** 分类排行的分类图标 key（商家排行没有） */
  iconName?: string | null;
  /** 商家排行的商家头像（分类排行没有） */
  iconUrl?: string | null;
  id: string;
  name: string;
  /** 小分类所属的大分类名称（大分类本身与商家没有） */
  parentName?: string | null;
  transactionCount: number;
};

/** 统计页某一收支方向（支出 / 收入）的数据。 */
export type StatisticsFlowView = {
  categoryRanking: StatisticsRankItem[];
  /** 当月每天的合计，下标 0 是 1 日。 */
  dailyAmounts: string[];
  merchantRanking: StatisticsRankItem[];
  /** 上个月同一方向的合计，用于「比上月」。 */
  previousTotal: string;
};

export type StatisticsAmountSummary = {
  balance: string;
  currency: string;
  expense: string;
  income: string;
  missingRateCount?: number;
};

export type StatisticsViewData = {
  /**
   * 已经过去（含今天）的天数：过去的月份 = 当月天数，本月 = 今天几号，未来的月份 = 0。
   * 用于日均与每日趋势里还没到的日子。
   */
  elapsedDayCount: number;
  expense: StatisticsFlowView;
  income: StatisticsFlowView;
  month: string;
  monthLabel: string;
  nextMonth: string;
  previousMonth: string;
  summary: StatisticsAmountSummary;
};
