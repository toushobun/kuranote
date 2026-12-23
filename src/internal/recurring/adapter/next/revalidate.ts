import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";

/** 定期记账写入后失效定期记账页与首页（首页显示待记账）。 */
export function revalidateRecurringMutation(): void {
  revalidatePath(routePaths.recurring);
  revalidatePath(routePaths.dashboard);
}
