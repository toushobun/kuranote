import { translate } from "i18n/translate";

export const statisticsErrorCodes = {
  dashboardLoadFailed: "statistics_dashboard_load_failed",
  ledgerInvalid: "statistics_ledger_invalid",
  monthlyLoadFailed: "statistics_monthly_load_failed",
} as const;

export const statisticsErrorMessages = {
  categoriesLoadFailed: translate(
    "statisticsErrors.statisticsError.categoriesLoadFailed",
  ),
  dashboardAccountsLoadFailed: translate(
    "statisticsErrors.statisticsError.dashboardAccountsLoadFailed",
  ),
  ledgerInvalid: translate("statisticsErrors.statisticsError.ledgerInvalid"),
  ledgerLoadFailed: translate(
    "statisticsErrors.statisticsError.ledgerLoadFailed",
  ),
  monthlyLoadFailed: translate(
    "statisticsErrors.statisticsError.monthlyLoadFailed",
  ),
  relatedDataLoadFailed: translate(
    "statisticsErrors.statisticsError.relatedDataLoadFailed",
  ),
} as const;
