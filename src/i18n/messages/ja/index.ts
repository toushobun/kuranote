import type { LocaleMessages } from "../../localeMessagesType";
import { account } from "./account";
import { accountErrors } from "./accountErrors";
import { accountType } from "./accountType";
import { accountUi } from "./accountUi";
import { actionPending } from "./actionPending";
import { actionSuccess } from "./actionSuccess";
import { activityLog } from "./activityLog";
import { activityLogErrors } from "./activityLogErrors";
import { apiToken } from "./apiToken";
import { appName } from "./appName";
import { appUi } from "./appUi";
import { authErrors } from "./authErrors";
import { authUi } from "./authUi";
import { authValidators } from "./authValidators";
import { balanceAdjustment } from "./balanceAdjustment";
import { category } from "./category";
import { categoryErrors } from "./categoryErrors";
import { categoryTypes } from "./categoryTypes";
import { categoryUi } from "./categoryUi";
import { concurrentModificationErrors } from "./concurrentModificationErrors";
import { currentLedgerErrors } from "./currentLedgerErrors";
import { dashboardUi } from "./dashboardUi";
import { dataExportErrors } from "./dataExportErrors";
import { dataImportErrors } from "./dataImportErrors";
import { dataImportExport } from "./dataImportExport";
import { dataImportFormat } from "./dataImportFormat";
import { dateTime } from "./dateTime";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { exchangeRateErrors } from "./exchangeRateErrors";
import { expandableGroup } from "./expandableGroup";
import { fallbackNames } from "./fallbackNames";
import { format } from "./format";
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
import { ledgerSetupTemplate } from "./ledgerSetupTemplate";
import { ledgerTypes } from "./ledgerTypes";
import { ledgerUi } from "./ledgerUi";
import { listSelection } from "./listSelection";
import { loginUi } from "./loginUi";
import { merchant } from "./merchant";
import { merchantErrors } from "./merchantErrors";
import { merchantPreset } from "./merchantPreset";
import { merchantUi } from "./merchantUi";
import { navigation } from "./navigation";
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
import { temporaryMemo } from "./temporaryMemo";
import { themeColor } from "./themeColor";
import { themeUi } from "./themeUi";
import { transaction } from "./transaction";
import { transactionAttachment } from "./transactionAttachment";
import { transactionBusinessBadge } from "./transactionBusinessBadge";
import { transactionDateTimePicker } from "./transactionDateTimePicker";
import { transactionErrors } from "./transactionErrors";
import { transactionFallbackLabels } from "./transactionFallbackLabels";
import { transactionFilter } from "./transactionFilter";
import { transactionMessages } from "./transactionMessages";
import { transactionSaveQueue } from "./transactionSaveQueue";
import { transactionSpecialStatus } from "./transactionSpecialStatus";
import { transactionStepFlow } from "./transactionStepFlow";
import { transactionTypes } from "./transactionTypes";
import { transactionUi } from "./transactionUi";
import { unsavedChanges } from "./unsavedChanges";
import { userErrors } from "./userErrors";
import { userTheme } from "./userTheme";
import { websiteIconErrors } from "./websiteIconErrors";

/** 日语字典（#1148）。还没翻译的模块用简体中文（见 server/localeMessages.ts）。 */
export const jaMessages = {
  account,
  accountErrors,
  accountType,
  accountUi,
  actionPending,
  actionSuccess,
  activityLog,
  activityLogErrors,
  apiToken,
  appName,
  appUi,
  authErrors,
  authUi,
  authValidators,
  balanceAdjustment,
  category,
  categoryErrors,
  categoryTypes,
  categoryUi,
  concurrentModificationErrors,
  currentLedgerErrors,
  dashboardUi,
  dataExportErrors,
  dataImportErrors,
  dataImportExport,
  dataImportFormat,
  dateTime,
  entityAvatar,
  exchangeRate,
  exchangeRateErrors,
  expandableGroup,
  fallbackNames,
  format,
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
  ledgerSetupTemplate,
  ledgerTypes,
  ledgerUi,
  listSelection,
  loginUi,
  merchant,
  merchantErrors,
  merchantPreset,
  merchantUi,
  navigation,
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
  temporaryMemo,
  themeColor,
  themeUi,
  transaction,
  transactionAttachment,
  transactionBusinessBadge,
  transactionDateTimePicker,
  transactionErrors,
  transactionFallbackLabels,
  transactionFilter,
  transactionMessages,
  transactionSaveQueue,
  transactionSpecialStatus,
  transactionStepFlow,
  transactionTypes,
  transactionUi,
  unsavedChanges,
  userErrors,
  userTheme,
  websiteIconErrors,
} as const satisfies LocaleMessages;
