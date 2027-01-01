import { translatedMessages } from "i18n/translatedMessages";

export const statisticsErrorCodes = {
  dashboardLoadFailed: "statistics_dashboard_load_failed",
  ledgerInvalid: "statistics_ledger_invalid",
  monthlyLoadFailed: "statistics_monthly_load_failed",
} as const;

export const statisticsErrorMessages = translatedMessages({
  categoriesLoadFailed: "statisticsErrors.statisticsError.categoriesLoadFailed",
  dashboardAccountsLoadFailed:
    "statisticsErrors.statisticsError.dashboardAccountsLoadFailed",
  ledgerInvalid: "statisticsErrors.statisticsError.ledgerInvalid",
  ledgerLoadFailed: "statisticsErrors.statisticsError.ledgerLoadFailed",
  monthlyLoadFailed: "statisticsErrors.statisticsError.monthlyLoadFailed",
  relatedDataLoadFailed:
    "statisticsErrors.statisticsError.relatedDataLoadFailed",
});
