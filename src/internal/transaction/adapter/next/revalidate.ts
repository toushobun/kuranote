import { revalidatePath } from "next/cache";

import {
  accountDetailPagePath,
  categoryDetailPagePath,
  merchantDetailPagePath,
  routePaths,
  transactionEditPagePath,
} from "config/paths";

/** Transaction 写操作成功后的唯一缓存失效入口。 */
export function revalidateTransactionMutation() {
  revalidatePath(routePaths.accounts);
  revalidatePath(routePaths.transactions);
  revalidatePath(routePaths.transactionsNew);
  // 从定期记账「待记账」保存的记录会让待记账消失（#1350）。
  revalidatePath(routePaths.recurring);
  // 再记一笔的次数与上次金额（#1542）。
  revalidatePath(routePaths.repeatEntry);
  revalidatePath(transactionEditPagePath, "page");
  // 商家 / 分类 / 账户详情页的合计与明细（#1502、#1528）。
  revalidatePath(merchantDetailPagePath, "page");
  revalidatePath(categoryDetailPagePath, "page");
  revalidatePath(accountDetailPagePath, "page");
}
