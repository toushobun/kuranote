/** 再记一笔（#1542）的界面文案。 */
export const repeatEntry = {
  title: "再记一笔",
  backToHome: "返回首页",
  periodTabs: "参考范围",
  periodLabels: {
    "1m": "近 1 个月",
    "3m": "近 3 个月",
    "1y": "近 1 年",
  },
  pickMerchant: "选择商家",
  changeMerchant: "换商家",
  patterns: "订单",
  loading: "读取中",
  empty:
    "{period, select, 1m {近 1 个月} 3m {近 3 个月} other {近 1 年}}没有记录",
  showYear: "看近 1 年",
  count: "{count} 次",
  itemCount: "{count} 项",
  lastAmount: "上次 {amount}",
} as const;
