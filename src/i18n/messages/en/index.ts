import type { LocaleMessages } from "../../localeMessagesType";
import { account } from "./account";
import { accountType } from "./accountType";
import { accountUi } from "./accountUi";
import { actionPending } from "./actionPending";
import { activityLogErrors } from "./activityLogErrors";
import { appName } from "./appName";
import { appUi } from "./appUi";
import { authUi } from "./authUi";
import { authValidators } from "./authValidators";
import { balanceAdjustment } from "./balanceAdjustment";
import { categoryTypes } from "./categoryTypes";
import { concurrentModificationErrors } from "./concurrentModificationErrors";
import { currentLedgerErrors } from "./currentLedgerErrors";
import { dashboardUi } from "./dashboardUi";
import { dataExportErrors } from "./dataExportErrors";
import { dateTime } from "./dateTime";
import { entityAvatar } from "./entityAvatar";
import { exchangeRate } from "./exchangeRate";
import { exchangeRateErrors } from "./exchangeRateErrors";
import { expandableGroup } from "./expandableGroup";
import { format } from "./format";
import { kuraIcon } from "./kuraIcon";
import { ledgerAccessErrors } from "./ledgerAccessErrors";
import { ledgerCreateErrors } from "./ledgerCreateErrors";
import { ledgerDeletion } from "./ledgerDeletion";
import { ledgerIcon } from "./ledgerIcon";
import { ledgerPlaceholderMemberErrors } from "./ledgerPlaceholderMemberErrors";
import { ledgerTypes } from "./ledgerTypes";
import { listSelection } from "./listSelection";
import { loginUi } from "./loginUi";
import { merchantPreset } from "./merchantPreset";
import { merchantUi } from "./merchantUi";
import { navigation } from "./navigation";
import { navigationUi } from "./navigationUi";
import { noLedger } from "./noLedger";
import { recurringErrors } from "./recurringErrors";
import { regionPreset } from "./regionPreset";
import { registerUi } from "./registerUi";
import { repeatEntry } from "./repeatEntry";
import { search } from "./search";
import { settingsUi } from "./settingsUi";
import { sharedErrors } from "./sharedErrors";
import { sharedUi } from "./sharedUi";
import { sortable } from "./sortable";
import { spendingDetail } from "./spendingDetail";
import { statistics } from "./statistics";
import { statisticsErrors } from "./statisticsErrors";
import { statisticsUi } from "./statisticsUi";
import { themeColor } from "./themeColor";
import { themeUi } from "./themeUi";
import { transactionAttachment } from "./transactionAttachment";
import { transactionBusinessBadge } from "./transactionBusinessBadge";
import { transactionFallbackLabels } from "./transactionFallbackLabels";
import { transactionSpecialStatus } from "./transactionSpecialStatus";
import { transactionTypes } from "./transactionTypes";
import { unsavedChanges } from "./unsavedChanges";
import { userTheme } from "./userTheme";
import { websiteIconErrors } from "./websiteIconErrors";

/** 英语字典（#1148）。还没翻译的模块用简体中文（见 server/localeMessages.ts）。 */
export const enMessages = {
  account,
  accountType,
  accountUi,
  actionPending,
  activityLogErrors,
  appName,
  appUi,
  authUi,
  authValidators,
  balanceAdjustment,
  categoryTypes,
  concurrentModificationErrors,
  currentLedgerErrors,
  dashboardUi,
  dataExportErrors,
  dateTime,
  entityAvatar,
  exchangeRate,
  exchangeRateErrors,
  expandableGroup,
  format,
  kuraIcon,
  ledgerAccessErrors,
  ledgerCreateErrors,
  ledgerDeletion,
  ledgerIcon,
  ledgerPlaceholderMemberErrors,
  ledgerTypes,
  listSelection,
  loginUi,
  merchantPreset,
  merchantUi,
  navigation,
  navigationUi,
  noLedger,
  recurringErrors,
  regionPreset,
  registerUi,
  repeatEntry,
  search,
  settingsUi,
  sharedErrors,
  sharedUi,
  sortable,
  spendingDetail,
  statistics,
  statisticsErrors,
  statisticsUi,
  themeColor,
  themeUi,
  transactionAttachment,
  transactionBusinessBadge,
  transactionFallbackLabels,
  transactionSpecialStatus,
  transactionTypes,
  unsavedChanges,
  userTheme,
  websiteIconErrors,
} as const satisfies Partial<LocaleMessages>;
