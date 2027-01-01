import { repeatEntryMessages } from "config/repeatEntryMessages";
import { translate } from "i18n/translate";
import {
  dataExportPageMessages,
  dataImportExportPageMessages,
  dataImportPageMessages,
  dataTransferBackMessages,
  suishoujiImportMessages,
} from "config/dataImportExportMessages";
import { routePaths } from "config/paths";
import { flowMessages } from "config/transactionStepFlowMessages";

const transactionBack = {
  href: routePaths.transactions,
  label: translate("transaction.page.backToTransactions"),
};

export const noLedgerMessages = {
  title: "还没有账本",
  notCreated: "未创建",
  pages: {
    transactions: {
      title: translate("transaction.page.title"),
    },
    transactionSearch: {
      title: "搜索记录",
      back: transactionBack,
    },
    transactionNew: {
      title: flowMessages.title,
      back: transactionBack,
    },
    transactionEdit: {
      title: flowMessages.editTitle,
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
      title: repeatEntryMessages.title,
      back: {
        href: routePaths.dashboard,
        label: repeatEntryMessages.backToHome,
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
      title: dataImportExportPageMessages.title,
      back: {
        href: routePaths.settings,
        label: dataImportExportPageMessages.backToSettings,
      },
    },
    dataImport: {
      title: dataImportPageMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
    },
    dataImportSuishouji: {
      title: suishoujiImportMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
    },
    dataExport: {
      title: dataExportPageMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
    },
  },
} as const;
