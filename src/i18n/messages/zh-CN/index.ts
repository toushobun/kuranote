import { account } from "./account";
import { actionPending } from "./actionPending";
import { apiToken } from "./apiToken";
import { balanceAdjustment } from "./balanceAdjustment";
import { category } from "./category";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { expandableGroup } from "./expandableGroup";
import { ledger } from "./ledger";
import { ledgerDeletion } from "./ledgerDeletion";
import { ledgerSetup } from "./ledgerSetup";
import { listSelection } from "./listSelection";
import { placeholderMember } from "./placeholderMember";
import { search } from "./search";
import { settings } from "./settings";
import { sortable } from "./sortable";
import { unsavedChanges } from "./unsavedChanges";

/**
 * 简体中文字典（基准）。按模块拆文件，key 以模块名为第一段，
 * 例如 `translate("apiToken.title")`。
 */
export const zhCNMessages = {
  account,
  actionPending,
  apiToken,
  balanceAdjustment,
  category,
  entityAvatar,
  exchangeRate,
  expandableGroup,
  ledger,
  ledgerDeletion,
  ledgerSetup,
  listSelection,
  placeholderMember,
  search,
  settings,
  sortable,
  unsavedChanges,
} as const;

export type AppMessages = typeof zhCNMessages;
