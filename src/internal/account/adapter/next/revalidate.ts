import { revalidatePath } from "next/cache";

import { accountDetailPagePath, routePaths } from "config/paths";

/** Account 写操作成功后统一失效账户、账户详情、交易记录和仪表盘缓存。 */
export function revalidateAccountMutation(): void {
  revalidatePath(routePaths.accounts);
  revalidatePath(accountDetailPagePath, "page");
  revalidatePath(routePaths.transactions);
  revalidatePath(routePaths.dashboard);
}
