import type { LocaleMessages } from "../../localeMessagesType";

export const appUi = {
  editError: {
    retryLater: "Please try again later.",
    descriptionWithDigest: "{description} Error ID: {digest}",
    pageTitle: "Edit record",
    subtitle: "An error occurred while loading the record.",
    title: "Could not load the record",
    retry: "Reload record",
  },
  tokenError: {
    backToHome: "Back to home",
    reload: "Reload",
    description:
      "Please try again later, or ask the ledger admin to resend the invite.",
    title: "The invite page could not load",
  },
  merchantsError: {
    retry: "Reload",
    description:
      "Merchant info is unavailable right now. Please try again later.",
    title: "Could not load merchants",
  },
  notFoundMessages: {
    title: "Page not found",
    backToTransactions: "Back to records",
  },
  tokenLoading: {
    loading: "Loading invite",
  },
  indexLoading: {
    loading: "Loading",
  },
  statisticsLoading: {
    loading: "Loading",
  },
  newLoading: {
    loading: "Preparing the new merchant page, please wait.",
  },
  pageRefreshing: "Updating",
  dashboardLoading: {
    loading: "Loading",
  },
} as const satisfies LocaleMessages["appUi"];
