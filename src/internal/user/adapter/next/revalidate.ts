import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";

export const userProfileRevalidatePaths = [
  routePaths.dashboard,
  routePaths.transactions,
  routePaths.transactionsNew,
  routePaths.transactionsSearch,
  routePaths.accounts,
  routePaths.statistics,
  routePaths.settings,
  routePaths.settingsProfile,
  routePaths.ledgers,
] as const;

/** 用户资料写入成功后统一失效会显示昵称或头像的页面。 */
export function revalidateUserProfileMutation(): void {
  userProfileRevalidatePaths.forEach((path) => revalidatePath(path));
  revalidatePath("/ledgers/[ledgerId]/settings", "page");
}

/** 收支配色写入成功后只失效 App 偏好设置页。 */
export function revalidateTransactionColorSchemeMutation(): void {
  revalidatePath(routePaths.settingsPreferences);
}

/** 问候语设置写入成功后失效首页与 App 偏好设置页。 */
export function revalidateHomeGreetingSettingsMutation(): void {
  revalidatePath(routePaths.dashboard);
  revalidatePath(routePaths.settingsPreferences);
}
