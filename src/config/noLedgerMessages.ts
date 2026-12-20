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
  ledgersDescription: "创建账本后，就可以开始整理家庭记录。",
  pages: {
    transactions: {
      title: transactionPageMessages.title,
      description: "创建账本后，就可以查看记录明细。",
    },
    transactionSearch: {
      title: "搜索记录",
      back: transactionBack,
      description: "创建账本后，就可以搜索记账记录。",
    },
    transactionNew: {
      title: flowMessages.title,
      back: transactionBack,
      description: "创建账本后，就可以开始记账。",
    },
    transactionEdit: {
      title: flowMessages.editTitle,
      back: transactionBack,
      description: "创建账本后，就可以编辑记账记录。",
    },
    statistics: {
      title: statisticsPageMessages.title,
      description: "创建账本后，就可以查看收支统计。",
    },
    accounts: {
      title: accountPageMessages.title,
      back: {
        href: routePaths.settings,
        label: accountPageMessages.backToSettings,
      },
      description: "创建账本后，就可以管理账户。",
    },
    accountNew: {
      title: accountFormMessages.createTitle,
      back: {
        href: routePaths.accounts,
        label: accountFormMessages.backToAccounts,
      },
      description: "创建账本后，就可以新增账户。",
    },
    accountEdit: {
      title: accountFormMessages.editTitle,
      back: {
        href: routePaths.accounts,
        label: accountFormMessages.backToAccounts,
      },
      description: "创建账本后，就可以编辑账户。",
    },
    merchants: {
      title: merchantPageMessages.title,
      back: {
        href: routePaths.settings,
        label: merchantPageMessages.backToSettings,
      },
      description: "创建账本后，就可以管理商家。",
    },
    merchantNew: {
      title: merchantText.create,
      back: {
        href: routePaths.merchants,
        label: merchantPageMessages.backToMerchants,
      },
      description: "创建账本后，就可以新增商家。",
    },
    merchantEdit: {
      title: merchantText.edit,
      back: {
        href: routePaths.merchants,
        label: merchantPageMessages.backToMerchants,
      },
      description: "创建账本后，就可以编辑商家。",
    },
    categories: {
      title: categoryPageMessages.title,
      back: {
        href: routePaths.settings,
        label: categoryPageMessages.backToSettings,
      },
      description: "创建账本后，就可以管理分类。",
    },
    data: {
      title: dataImportExportPageMessages.title,
      back: {
        href: routePaths.settings,
        label: dataImportExportPageMessages.backToSettings,
      },
      description: "创建账本后，就可以导入和导出记账数据。",
    },
    dataImport: {
      title: dataImportPageMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
      description: "创建账本后，就可以导入记账数据。",
    },
    dataImportSuishouji: {
      title: suishoujiImportMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
      description: "创建账本后，就可以导入随手记的数据。",
    },
    dataExport: {
      title: dataExportPageMessages.title,
      back: {
        href: routePaths.settingsData,
        label: dataTransferBackMessages.backToEntry,
      },
      description: "创建账本后，就可以导出记账数据。",
    },
  },
} as const;
