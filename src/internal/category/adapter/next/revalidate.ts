import { revalidatePath } from "next/cache";

import { categoryDetailPagePath, routePaths } from "config/paths";

/** Category 写操作唯一的模块级缓存失效入口。 */
export function revalidateCategoryMutation(): void {
  revalidatePath(routePaths.categories);
  // 分类详情页的名称、图标（#1528）。
  revalidatePath(categoryDetailPagePath, "page");
}
