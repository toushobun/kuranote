import type { LocaleMessages } from "../../localeMessagesType";

export const category = {
  page: {
    title: "カテゴリ管理",
    backToSettings: "設定に戻る",
    backToCategories: "カテゴリ管理に戻る",
    loading: "カテゴリデータを読み込み中",
    typeTabsLabel: "カテゴリの種類",
    editLabel: "{name}を編集",
    childCount: "小分類 {count} 件",
    childEmpty: "小分類はまだありません",
  },
  success: {
    create: "追加しました",
    update: "保存しました",
    archive: "削除しました",
    merge: "統合しました",
  },
  move: {
    moved: "「{name}」を「{parentName}」に移動しました",
    dropHint: "離すと「{parentName}」に移動",
    failureTitle: "小分類を移動できませんでした",
  },
  merge: {
    entry: "ほかの小分類に統合",
    pickTitle: "統合先の小分類",
    searchPlaceholder: "小分類を検索",
    optionsEmpty: "統合できる小分類がありません",
    recordCount: "{count} 件の記録",
    similar: "名前が似ています",
    close: "閉じる",
    back: "戻る",
    confirmTitle: "小分類を統合",
    sideCaption: "{parentName} · {count} 件",
    keepTitle: "統合後に残す",
    keepOption: "{name}（{parentName}）",
    recordsMoved:
      "「{removeName}」の記録 {moved} 件を「{keepName}」に移し、合計 {total} 件になります",
    irreversible: "統合は取り消せません",
    submit: "統合",
    errorTitle: "小分類を統合できませんでした",
  },
  archive: {
    action: "このカテゴリを削除",
  },
  archiveConfirm: {
    title: "このカテゴリを削除しますか？",
    confirm: "削除",
  },
  system: {
    locked: "システムカテゴリは変更・削除できません。",
    invalid: "システムカテゴリの種類または所属が正しくありません。",
    parentLocked: "システムの大分類にはほかの小分類を追加できません。",
    nameReserved:
      "「特別収入」「返金」「精算」はシステムで予約された名前です。別の名前にしてください。",
  },
  search: {
    placeholder: "{typeLabel}のカテゴリを検索",
  },
  create: {
    title: "カテゴリを追加",
    failure: "カテゴリを追加できませんでした",
  },
  iconField: {
    searchPlaceholder: "例：ビール、ペット、家賃",
  },
  batchDelete: {
    confirmTitle: "小分類 {count} 件を削除しますか？",
    deleted: "小分類 {count} 件を削除しました",
    nothingDeleted: "削除された小分類はありません",
    skipped: "小分類 {count} 件はすでに削除されています",
    unit: "件の小分類",
  },
  systemNames: {
    special_income: "特別収入",
    refund: "返金",
    reimbursement: "精算",
    system_expense: "システム",
    consumption_tax: "税金",
    discount: "値引き・ポイント",
    transfer_fee: "手数料",
  },
} as const satisfies LocaleMessages["category"];
