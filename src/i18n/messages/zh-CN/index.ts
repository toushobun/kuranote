import { actionPending } from "./actionPending";
import { apiToken } from "./apiToken";
import { balanceAdjustment } from "./balanceAdjustment";
import { entityAvatar } from "./entityAvatar";
import { expandableGroup } from "./expandableGroup";
import { ledgerDeletion } from "./ledgerDeletion";
import { listSelection } from "./listSelection";
import { sortable } from "./sortable";
import { unsavedChanges } from "./unsavedChanges";

/**
 * 简体中文字典（基准）。按模块拆文件，key 以模块名为第一段，
 * 例如 `translate("apiToken.title")`。
 */
export const zhCNMessages = {
  actionPending,
  apiToken,
  balanceAdjustment,
  entityAvatar,
  expandableGroup,
  ledgerDeletion,
  listSelection,
  sortable,
  unsavedChanges,
} as const;

export type AppMessages = typeof zhCNMessages;
