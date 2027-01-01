import { account } from "./account";
import { accountErrors } from "./accountErrors";
import { actionPending } from "./actionPending";
import { activityLog } from "./activityLog";
import { activityLogErrors } from "./activityLogErrors";
import { apiToken } from "./apiToken";
import { authErrors } from "./authErrors";
import { balanceAdjustment } from "./balanceAdjustment";
import { category } from "./category";
import { categoryErrors } from "./categoryErrors";
import { concurrentModificationErrors } from "./concurrentModificationErrors";
import { currentLedgerErrors } from "./currentLedgerErrors";
import { dataExportErrors } from "./dataExportErrors";
import { dataImportErrors } from "./dataImportErrors";
import { dataImportExport } from "./dataImportExport";
import { dateTime } from "./dateTime";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { exchangeRateErrors } from "./exchangeRateErrors";
import { expandableGroup } from "./expandableGroup";
import { homeGreeting } from "./homeGreeting";
import { ledger } from "./ledger";
import { ledgerAccessErrors } from "./ledgerAccessErrors";
import { ledgerCreateErrors } from "./ledgerCreateErrors";
import { ledgerDeletion } from "./ledgerDeletion";
import { ledgerInviteErrors } from "./ledgerInviteErrors";
import { ledgerPlaceholderMemberErrors } from "./ledgerPlaceholderMemberErrors";
import { ledgerSettingsErrors } from "./ledgerSettingsErrors";
import { ledgerSetup } from "./ledgerSetup";
import { ledgerSetupErrors } from "./ledgerSetupErrors";
import { listSelection } from "./listSelection";
import { merchant } from "./merchant";
import { merchantErrors } from "./merchantErrors";
import { merchantPreset } from "./merchantPreset";
import { noLedger } from "./noLedger";
import { placeholderMember } from "./placeholderMember";
import { recurring } from "./recurring";
import { recurringErrors } from "./recurringErrors";
import { regionPreset } from "./regionPreset";
import { repeatEntry } from "./repeatEntry";
import { search } from "./search";
import { settings } from "./settings";
import { sharedErrors } from "./sharedErrors";
import { sortable } from "./sortable";
import { spendingDetail } from "./spendingDetail";
import { statistics } from "./statistics";
import { statisticsErrors } from "./statisticsErrors";
import { transaction } from "./transaction";
import { transactionAttachment } from "./transactionAttachment";
import { transactionDateTimePicker } from "./transactionDateTimePicker";
import { transactionErrors } from "./transactionErrors";
import { transactionSaveQueue } from "./transactionSaveQueue";
import { transactionStepFlow } from "./transactionStepFlow";
import { unsavedChanges } from "./unsavedChanges";
import { userErrors } from "./userErrors";
import { websiteIconErrors } from "./websiteIconErrors";

/**
 * 简体中文字典（基准）。按模块拆文件，key 以模块名为第一段，
 * 例如 `translate("apiToken.title")`。
 */
export const zhCNMessages = {
  account,
  accountErrors,
  actionPending,
  activityLog,
  activityLogErrors,
  apiToken,
  authErrors,
  balanceAdjustment,
  category,
  categoryErrors,
  concurrentModificationErrors,
  currentLedgerErrors,
  dataExportErrors,
  dataImportErrors,
  dataImportExport,
  dateTime,
  entityAvatar,
  exchangeRate,
  exchangeRateErrors,
  expandableGroup,
  homeGreeting,
  ledger,
  ledgerAccessErrors,
  ledgerCreateErrors,
  ledgerDeletion,
  ledgerInviteErrors,
  ledgerPlaceholderMemberErrors,
  ledgerSettingsErrors,
  ledgerSetup,
  ledgerSetupErrors,
  listSelection,
  merchant,
  merchantErrors,
  merchantPreset,
  noLedger,
  placeholderMember,
  recurring,
  recurringErrors,
  regionPreset,
  repeatEntry,
  search,
  settings,
  sharedErrors,
  sortable,
  spendingDetail,
  statistics,
  statisticsErrors,
  transaction,
  transactionAttachment,
  transactionDateTimePicker,
  transactionErrors,
  transactionSaveQueue,
  transactionStepFlow,
  unsavedChanges,
  userErrors,
  websiteIconErrors,
} as const;

export type AppMessages = typeof zhCNMessages;
