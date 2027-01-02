import type { LocaleMessages } from "../../localeMessagesType";

export const transaction = {
  flowLabels: {
    expense: "支出",
    income: "収入",
  },
  page: {
    title: "レシート明細",
    backToTransactions: "明細に戻る",
    backToStatistics: "統計に戻る",
    filterLabel: "絞り込み",
    searchLabel: "検索",
  },
  setupHint: {
    addAccount: "口座を追加",
    transferMissingTwoAccounts: {
      title: "口座があと 2 つ必要です",
      description: "振替には口座が 2 つ以上必要です",
    },
    transferMissingOneAccount: {
      title: "口座があと 1 つ必要です",
      description: "振替には口座が 2 つ以上必要です",
    },
  },
  bottomEditorDrawer: {
    done: "完了",
    close: "{title}の編集を閉じる",
  },
  batchDelete: {
    confirmTitle: "{count} 件の記録を削除しますか？",
    deleted: "{count} 件を削除しました",
    nothingDeleted: "削除された記録はありません",
    skipped: {
      accountArchived: "{count} 件は口座が削除されているため削除していません",
      forbidden: "{count} 件はほかの人の記録のため削除していません",
      linked: "{count} 件は返金または精算に紐づいているため削除していません",
    },
    unit: "件",
  },
  saveResult: {
    created: {
      title: "記録しました",
    },
    deleted: {
      title: "削除しました",
    },
    updated: {
      title: "保存しました",
    },
  },
} as const satisfies LocaleMessages["transaction"];
