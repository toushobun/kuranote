import { translate } from "i18n/translate";
import { routePaths } from "config/paths";

const transactionBack = {
  href: routePaths.transactions,
  label: translate("transaction.page.backToTransactions"),
};

export const noLedgerMessages = {
  title: translate("noLedger.title"),
  notCreated: translate("noLedger.notCreated"),
  pages: {
    transactions: {
      title: translate("transaction.page.title"),
    },
    transactionSearch: {
      title: translate("noLedger.transactionSearchTitle"),
      back: transactionBack,
    },
    transactionNew: {
      title: translate("transactionStepFlow.flow.title"),
      back: transactionBack,
    },
    transactionEdit: {
      title: translate("transactionStepFlow.flow.editTitle"),
      back: transactionBack,
    },
    statistics: {
      title: translate("statistics.page.title"),
    },
    recurring: {
      title: translate("recurring.title"),
      back: {
        href: routePaths.dashboard,
        label: translate("recurring.backToHome"),
      },
    },
    repeatEntry: {
      title: translate("repeatEntry.title"),
      back: {
        href: routePaths.dashboard,
        label: translate("repeatEntry.backToHome"),
      },
    },
    accounts: {
      title: translate("account.page.title"),
      back: {
        href: routePaths.settings,
        label: translate("account.page.backToSettings"),
      },
    },
    accountNew: {
      title: translate("account.form.createTitle"),
      back: {
        href: routePaths.accounts,
        label: translate("account.form.backToAccounts"),
      },
    },
    accountDetail: {
      title: translate("account.page.title"),
      back: {
        href: routePaths.accounts,
        label: translate("account.form.backToAccounts"),
      },
    },
    accountEdit: {
      title: translate("account.form.editTitle"),
      back: {
        href: routePaths.accounts,
        label: translate("account.form.backToAccounts"),
      },
    },
    merchants: {
      title: translate("merchant.page.title"),
      back: {
        href: routePaths.settings,
        label: translate("merchant.page.backToSettings"),
      },
    },
    merchantNew: {
      title: translate("merchant.create"),
      back: {
        href: routePaths.merchants,
        label: translate("merchant.page.backToMerchants"),
      },
    },
    merchantDetail: {
      title: translate("merchant.page.title"),
      back: {
        href: routePaths.merchants,
        label: translate("merchant.page.backToMerchants"),
      },
    },
    merchantEdit: {
      title: translate("merchant.edit"),
      back: {
        href: routePaths.merchants,
        label: translate("merchant.page.backToMerchants"),
      },
    },
    categories: {
      title: translate("category.page.title"),
      back: {
        href: routePaths.settings,
        label: translate("category.page.backToSettings"),
      },
    },
    categoryDetail: {
      title: translate("category.page.title"),
      back: {
        href: routePaths.categories,
        label: translate("category.page.backToCategories"),
      },
    },
    activity: {
      title: translate("activityLog.title"),
      back: {
        href: routePaths.settings,
        label: translate("activityLog.backToSettings"),
      },
    },
    data: {
      title: translate("dataImportExport.page.title"),
      back: {
        href: routePaths.settings,
        label: translate("dataImportExport.page.backToSettings"),
      },
    },
    dataImport: {
      title: translate("dataImportExport.dataImportPage.title"),
      back: {
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      },
    },
    dataImportSuishouji: {
      title: translate("dataImportExport.suishoujiImport.title"),
      back: {
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      },
    },
    dataExport: {
      title: translate("dataImportExport.dataExportPage.title"),
      back: {
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      },
    },
  },
} as const;
