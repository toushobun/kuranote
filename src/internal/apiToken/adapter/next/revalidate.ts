import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";

/** 令牌生成 / 作废后失效令牌管理页。 */
export function revalidateApiTokenMutation(): void {
  revalidatePath(routePaths.settingsApiTokens);
}
