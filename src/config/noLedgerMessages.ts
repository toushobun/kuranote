import { activityLogMessages } from "config/activityLogMessages";
import { recurringMessages } from "config/recurringMessages";
import { repeatEntryMessages } from "config/repeatEntryMessages";
import { translate } from "i18n/translate";
import {
  dataExportPageMessages,
  dataImportExportPageMessages,
  dataImportPageMessages,
  dataTransferBackMessages,
  suishoujiImportMessages,
} from "config/dataImportExportMessages";
import { merchantPageMessages, merchantText } from "config/merchantText";
import { routePaths } from "config/paths";
import { statisticsPageMessages } from "config/statisticsMessages";
import { transactionPageMessages } from "config/transactionMessages";
import { flowMessages } from "config/transactionStepFlowMessages";

const transactionBack = {
  href: routePaths.transactions,
  label: transactionPageMessages.backToTransactions,
};

export const noLedgerMessages = {
  title: "还没有账本",
  notCreated: "未创建",
  pages: {
    transactions: {
      title: transactionPageMessages.title,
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
      title: statisticsPageMessages.title,
    },
    recurring: {
      title: recurringMessages.title,
      back: {
        href: routePaths.dashboard,
        label: recurringMessages.backToHome,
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
      title: merchantPageMessages.title,
      back: {
        href: routePaths.settings,
        label: merchantPageMessages.backToSettings,
      },
    },
    merchantNew: {
      title: merchantText.create,
      back: {
        href: routePaths.merchants,
        label: merchantPageMessages.backToMerchants,
      },
    },
    merchantDetail: {
      title: merchantPageMessages.title,
      back: {
        href: routePaths.merchants,
        label: merchantPageMessages.backToMerchants,
      },
    },
    merchantEdit: {
      title: merchantText.edit,
      back: {
        href: routePaths.merchants,
        label: merchantPageMessages.backToMerchants,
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
      title: activityLogMessages.title,
      back: {
        href: routePaths.settings,
        label: activityLogMessages.backToSettings,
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
