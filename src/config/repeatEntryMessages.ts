import type { MerchantRepeatPeriod } from "internal/transaction";

const periodLabels: Record<MerchantRepeatPeriod, string> = {
  "1m": "近 1 个月",
  "3m": "近 3 个月",
  "1y": "近 1 年",
};

/** 再记一笔（#1542）的界面文案。 */
export const repeatEntryMessages = {
  title: "再记一笔",
  backToHome: "返回首页",
  periodTabs: "参考范围",
  periodLabels,
  pickMerchant: "选择商家",
  changeMerchant: "换商家",
  patterns: "订单",
  loading: "读取中",
  empty: (period: MerchantRepeatPeriod) => `${periodLabels[period]}没有记录`,
  showYear: `看${periodLabels["1y"]}`,
  count: (count: number) => `${count} 次`,
  itemCount: (count: number) => `${count} 项`,
  lastAmount: (amount: string) => `上次 ${amount}`,
};
