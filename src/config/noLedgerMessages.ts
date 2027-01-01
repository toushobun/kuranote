import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import { routePaths } from "config/paths";

const transactionBack = {
  href: routePaths.transactions,
  get label() {
    return translate("transaction.page.backToTransactions");
  },
};

export const noLedgerMessages = {
  get title() {
    return translate("noLedger.title");
  },
  get notCreated() {
    return translate("noLedger.notCreated");
  },
  pages: {
    transactions: translatedMessages({
      title: "transaction.page.title",
    }),
    transactionSearch: {
      get title() {
        return translate("noLedger.transactionSearchTitle");
      },
      back: transactionBack,
    },
    transactionNew: {
      get title() {
        return translate("transactionStepFlow.flow.title");
      },
      back: transactionBack,
    },
    transactionEdit: {
      get title() {
        return translate("transactionStepFlow.flow.editTitle");
      },
      back: transactionBack,
    },
    statistics: translatedMessages({
      title: "statistics.page.title",
    }),
    recurring: {
      get title() {
        return translate("recurring.title");
      },
      back: {
        href: routePaths.dashboard,
        get label() {
          return translate("recurring.backToHome");
        },
      },
    },
    repeatEntry: {
      get title() {
        return translate("repeatEntry.title");
      },
      back: {
        href: routePaths.dashboard,
        get label() {
          return translate("repeatEntry.backToHome");
        },
      },
    },
    accounts: {
      get title() {
        return translate("account.page.title");
      },
      back: {
        href: routePaths.settings,
        get label() {
          return translate("account.page.backToSettings");
        },
      },
    },
    accountNew: {
      get title() {
        return translate("account.form.createTitle");
      },
      back: {
        href: routePaths.accounts,
        get label() {
          return translate("account.form.backToAccounts");
        },
      },
    },
    accountDetail: {
      get title() {
        return translate("account.page.title");
      },
      back: {
        href: routePaths.accounts,
        get label() {
          return translate("account.form.backToAccounts");
        },
      },
    },
    accountEdit: {
      get title() {
        return translate("account.form.editTitle");
      },
      back: {
        href: routePaths.accounts,
        get label() {
          return translate("account.form.backToAccounts");
        },
      },
    },
    merchants: {
      get title() {
        return translate("merchant.page.title");
      },
      back: {
        href: routePaths.settings,
        get label() {
          return translate("merchant.page.backToSettings");
        },
      },
    },
    merchantNew: {
      get title() {
        return translate("merchant.create");
      },
      back: {
        href: routePaths.merchants,
        get label() {
          return translate("merchant.page.backToMerchants");
        },
      },
    },
    merchantDetail: {
      get title() {
        return translate("merchant.page.title");
      },
      back: {
        href: routePaths.merchants,
        get label() {
          return translate("merchant.page.backToMerchants");
        },
      },
    },
    merchantEdit: {
      get title() {
        return translate("merchant.edit");
      },
      back: {
        href: routePaths.merchants,
        get label() {
          return translate("merchant.page.backToMerchants");
        },
      },
    },
    categories: {
      get title() {
        return translate("category.page.title");
      },
      back: {
        href: routePaths.settings,
        get label() {
          return translate("category.page.backToSettings");
        },
      },
    },
    categoryDetail: {
      get title() {
        return translate("category.page.title");
      },
      back: {
        href: routePaths.categories,
        get label() {
          return translate("category.page.backToCategories");
        },
      },
    },
    activity: {
      get title() {
        return translate("activityLog.title");
      },
      back: {
        href: routePaths.settings,
        get label() {
          return translate("activityLog.backToSettings");
        },
      },
    },
    data: {
      get title() {
        return translate("dataImportExport.page.title");
      },
      back: {
        href: routePaths.settings,
        get label() {
          return translate("dataImportExport.page.backToSettings");
        },
      },
    },
    dataImport: {
      get title() {
        return translate("dataImportExport.dataImportPage.title");
      },
      back: {
        href: routePaths.settingsData,
        get label() {
          return translate("dataImportExport.dataTransferBack.backToEntry");
        },
      },
    },
    dataImportSuishouji: {
      get title() {
        return translate("dataImportExport.suishoujiImport.title");
      },
      back: {
        href: routePaths.settingsData,
        get label() {
          return translate("dataImportExport.dataTransferBack.backToEntry");
        },
      },
    },
    dataExport: {
      get title() {
        return translate("dataImportExport.dataExportPage.title");
      },
      back: {
        href: routePaths.settingsData,
        get label() {
          return translate("dataImportExport.dataTransferBack.backToEntry");
        },
      },
    },
  },
} as const;
