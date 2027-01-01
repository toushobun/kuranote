import { account } from "./account";
import { accountErrors } from "./accountErrors";
import { accountUi } from "./accountUi";
import { actionPending } from "./actionPending";
import { activityLog } from "./activityLog";
import { activityLogErrors } from "./activityLogErrors";
import { apiToken } from "./apiToken";
import { appUi } from "./appUi";
import { authErrors } from "./authErrors";
import { authUi } from "./authUi";
import { balanceAdjustment } from "./balanceAdjustment";
import { category } from "./category";
import { categoryErrors } from "./categoryErrors";
import { categoryUi } from "./categoryUi";
import { concurrentModificationErrors } from "./concurrentModificationErrors";
import { currentLedgerErrors } from "./currentLedgerErrors";
import { dashboardUi } from "./dashboardUi";
import { dataExportErrors } from "./dataExportErrors";
import { dataImportErrors } from "./dataImportErrors";
import { dataImportExport } from "./dataImportExport";
import { dateTime } from "./dateTime";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { exchangeRateErrors } from "./exchangeRateErrors";
import { expandableGroup } from "./expandableGroup";
import { homeGreeting } from "./homeGreeting";
import { kuraIcon } from "./kuraIcon";
import { ledger } from "./ledger";
import { ledgerAccessErrors } from "./ledgerAccessErrors";
import { ledgerCreateErrors } from "./ledgerCreateErrors";
import { ledgerDeletion } from "./ledgerDeletion";
import { ledgerIcon } from "./ledgerIcon";
import { ledgerInviteErrors } from "./ledgerInviteErrors";
import { ledgerPlaceholderMemberErrors } from "./ledgerPlaceholderMemberErrors";
import { ledgerSettingsErrors } from "./ledgerSettingsErrors";
import { ledgerSetup } from "./ledgerSetup";
import { ledgerSetupErrors } from "./ledgerSetupErrors";
import { ledgerUi } from "./ledgerUi";
import { listSelection } from "./listSelection";
import { loginUi } from "./loginUi";
import { merchant } from "./merchant";
import { merchantErrors } from "./merchantErrors";
import { merchantPreset } from "./merchantPreset";
import { merchantUi } from "./merchantUi";
import { navigationUi } from "./navigationUi";
import { noLedger } from "./noLedger";
import { placeholderMember } from "./placeholderMember";
import { recurring } from "./recurring";
import { recurringErrors } from "./recurringErrors";
import { regionPreset } from "./regionPreset";
import { registerForm } from "./registerForm";
import { registerUi } from "./registerUi";
import { repeatEntry } from "./repeatEntry";
import { search } from "./search";
import { settings } from "./settings";
import { settingsUi } from "./settingsUi";
import { sharedErrors } from "./sharedErrors";
import { sharedUi } from "./sharedUi";
import { sortable } from "./sortable";
import { spendingDetail } from "./spendingDetail";
import { statistics } from "./statistics";
import { statisticsErrors } from "./statisticsErrors";
import { statisticsUi } from "./statisticsUi";
import { themeUi } from "./themeUi";
import { transaction } from "./transaction";
import { transactionAttachment } from "./transactionAttachment";
import { transactionBusinessBadge } from "./transactionBusinessBadge";
import { transactionDateTimePicker } from "./transactionDateTimePicker";
import { transactionErrors } from "./transactionErrors";
import { transactionFilter } from "./transactionFilter";
import { transactionSaveQueue } from "./transactionSaveQueue";
import { transactionStepFlow } from "./transactionStepFlow";
import { transactionUi } from "./transactionUi";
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
  accountUi,
  actionPending,
  activityLog,
  activityLogErrors,
  apiToken,
  appUi,
  authErrors,
  authUi,
  balanceAdjustment,
  category,
  categoryErrors,
  categoryUi,
  concurrentModificationErrors,
  currentLedgerErrors,
  dashboardUi,
  dataExportErrors,
  dataImportErrors,
  dataImportExport,
  dateTime,
  entityAvatar,
  exchangeRate,
  exchangeRateErrors,
  expandableGroup,
  homeGreeting,
  kuraIcon,
  ledger,
  ledgerAccessErrors,
  ledgerCreateErrors,
  ledgerDeletion,
  ledgerIcon,
  ledgerInviteErrors,
  ledgerPlaceholderMemberErrors,
  ledgerSettingsErrors,
  ledgerSetup,
  ledgerSetupErrors,
  ledgerUi,
  listSelection,
  loginUi,
  merchant,
  merchantErrors,
  merchantPreset,
  merchantUi,
  navigationUi,
  noLedger,
  placeholderMember,
  recurring,
  recurringErrors,
  regionPreset,
  registerForm,
  registerUi,
  repeatEntry,
  search,
  settings,
  settingsUi,
  sharedErrors,
  sharedUi,
  sortable,
  spendingDetail,
  statistics,
  statisticsErrors,
  statisticsUi,
  themeUi,
  transaction,
  transactionAttachment,
  transactionBusinessBadge,
  transactionDateTimePicker,
  transactionErrors,
  transactionFilter,
  transactionSaveQueue,
  transactionStepFlow,
  transactionUi,
  unsavedChanges,
  userErrors,
  websiteIconErrors,
} as const;

export type AppMessages = typeof zhCNMessages;
