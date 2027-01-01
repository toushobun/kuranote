/** 商家 / 分类 / 账户消费详情页（#1502、#1528）共用文案。 */
export const spendingDetailMessages = {
  back: "返回",
  balanceLabel: "当前余额",
  countLabel: "笔数",
  countValue: (count: number) => `${count} 笔`,
  currentMonthLabels: { expense: "本月支出", income: "本月收入" },
  edit: (name: string) => `编辑${name}`,
  latestLabel: "最近一次",
  monthlyAverageLabel: "月均",
  monthLabel: (month: number) => `${month}月`,
  monthlyTitles: { expense: "每月支出", income: "每月收入" },
  nextYear: "下一年",
  previousYear: "上一年",
  rankingEmpty: "还没有记录。",
  statisticsLabel: (name: string) => `${name}的统计`,
  totalLabels: { expense: "累计支出", income: "累计收入" },
  yearLabel: (year: number) => `${year}年`,
} as const;
