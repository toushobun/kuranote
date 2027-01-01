export const statistics = {
  page: {
    title: "统计",
    monthSwitcher: {
      next: "下个月",
      previous: "上个月",
    },
    flowTabsLabel: "收支类型",
    monthTotalLabels: {
      expense: "本月支出",
      income: "本月收入",
    },
    balanceLabel: "结余",
    dailyAverageLabels: {
      expense: "日均支出",
      income: "日均收入",
    },
    mascotAlt: "数硬币的小猫",
    dailyTrendTitles: {
      expense: "每日支出趋势",
      income: "每日收入趋势",
    },
    shareTitle: "分类占比",
    shareCenterLabels: {
      expense: "总支出",
      income: "总收入",
    },
    shareOtherLabel: "其他",
    rankingTabsLabel: "排行类型",
    rankingTabs: {
      category: "分类",
      merchant: "商家",
    },
    emptyRankingTitle: "暂无统计数据",
    emptyRankingDescriptions: {
      expense: "这个月还没有支出记录。",
      income: "这个月还没有收入记录。",
    },
  },
} as const;
