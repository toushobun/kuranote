import { activityLogMessages } from "config/activityLogMessages";
import { recurringMessages } from "config/recurringMessages";
import { repeatEntryMessages } from "config/repeatEntryMessages";
import {
  accountFormMessages,
  accountPageMessages,
} from "config/accountMessages";
import { categoryPageMessages } from "config/categoryMessages";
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
      title: accountPageMessages.title,
      back: {
        href: routePaths.settings,
        label: accountPageMessages.backToSettings,
      },
    },
    accountNew: {
      title: accountFormMessages.createTitle,
      back: {
        href: routePaths.accounts,
        label: accountFormMessages.backToAccounts,
      },
    },
    accountDetail: {
      title: accountPageMessages.title,
      back: {
        href: routePaths.accounts,
        label: accountFormMessages.backToAccounts,
      },
    },
    accountEdit: {
      title: accountFormMessages.editTitle,
      back: {
        href: routePaths.accounts,
        label: accountFormMessages.backToAccounts,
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
      title: categoryPageMessages.title,
      back: {
        href: routePaths.settings,
        label: categoryPageMessages.backToSettings,
      },
    },
    categoryDetail: {
      title: categoryPageMessages.title,
      back: {
        href: routePaths.categories,
        label: categoryPageMessages.backToCategories,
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
