import { account } from "./account";
import { actionPending } from "./actionPending";
import { activityLog } from "./activityLog";
import { apiToken } from "./apiToken";
import { balanceAdjustment } from "./balanceAdjustment";
import { category } from "./category";
import { dataImportExport } from "./dataImportExport";
import { dateTime } from "./dateTime";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { expandableGroup } from "./expandableGroup";
import { homeGreeting } from "./homeGreeting";
import { ledger } from "./ledger";
import { ledgerDeletion } from "./ledgerDeletion";
import { ledgerSetup } from "./ledgerSetup";
import { listSelection } from "./listSelection";
import { merchant } from "./merchant";
import { merchantPreset } from "./merchantPreset";
import { noLedger } from "./noLedger";
import { placeholderMember } from "./placeholderMember";
import { recurring } from "./recurring";
import { regionPreset } from "./regionPreset";
import { repeatEntry } from "./repeatEntry";
import { search } from "./search";
import { settings } from "./settings";
import { sortable } from "./sortable";
import { spendingDetail } from "./spendingDetail";
import { statistics } from "./statistics";
import { transaction } from "./transaction";
import { transactionAttachment } from "./transactionAttachment";
import { transactionDateTimePicker } from "./transactionDateTimePicker";
import { transactionSaveQueue } from "./transactionSaveQueue";
import { transactionStepFlow } from "./transactionStepFlow";
import { unsavedChanges } from "./unsavedChanges";

/**
 * 简体中文字典（基准）。按模块拆文件，key 以模块名为第一段，
 * 例如 `translate("apiToken.title")`。
 */
export const zhCNMessages = {
  account,
  actionPending,
  activityLog,
  apiToken,
  balanceAdjustment,
  category,
  dataImportExport,
  dateTime,
  entityAvatar,
  exchangeRate,
  expandableGroup,
  homeGreeting,
  ledger,
  ledgerDeletion,
  ledgerSetup,
  listSelection,
  merchant,
  merchantPreset,
  noLedger,
  placeholderMember,
  recurring,
  regionPreset,
  repeatEntry,
  search,
  settings,
  sortable,
  spendingDetail,
  statistics,
  transaction,
  transactionAttachment,
  transactionDateTimePicker,
  transactionSaveQueue,
  transactionStepFlow,
  unsavedChanges,
} as const;

export type AppMessages = typeof zhCNMessages;
