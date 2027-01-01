import type { MerchantRepeatItem } from "internal/transaction/schema";

/** 再记一笔（#1542）的样本：自己在商家亲手记的普通支出记录，新的在前。 */
export type MerchantRepeatRecord = {
  id: string;
  transactionAt: string;
  amount: string;
  currency: string;
  items: MerchantRepeatItem[];
};
