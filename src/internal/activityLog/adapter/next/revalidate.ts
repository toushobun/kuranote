import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";

/** 撤回操作后记录、余额、统计都会变，失效相关页面。 */
export function revalidateActivityUndo(): void {
  [
    routePaths.dashboard,
    routePaths.accounts,
    routePaths.transactions,
    routePaths.statistics,
    routePaths.settingsActivity,
  ].forEach((path) => revalidatePath(path));
}
