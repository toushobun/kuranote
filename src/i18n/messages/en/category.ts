import type { LocaleMessages } from "../../localeMessagesType";

export const category = {
  page: {
    title: "Categories",
    backToSettings: "Back to settings",
    backToCategories: "Back to categories",
    loading: "Loading categories",
    typeTabsLabel: "Category type",
    editLabel: "Edit {name}",
    childCount: "{count} subcategories",
    childEmpty: "No subcategories yet",
  },
  success: {
    create: "Added",
    update: "Saved",
    archive: "Deleted",
    merge: "Merged",
  },
  move: {
    moved: 'Moved "{name}" to "{parentName}"',
    dropHint: 'Release to move to "{parentName}"',
    failureTitle: "Could not move subcategory",
  },
  merge: {
    entry: "Merge into another subcategory",
    pickTitle: "Merge with which subcategory",
    searchPlaceholder: "Search subcategories",
    optionsEmpty: "No subcategories to merge with",
    recordCount: "{count} records",
    similar: "Similar name",
    close: "Close",
    back: "Back",
    confirmTitle: "Merge subcategories",
    sideCaption: "{parentName} · {count}",
    keepTitle: "Keep after merging",
    keepOption: "{name} ({parentName})",
    recordsMoved:
      '{moved} records from "{removeName}" move to "{keepName}", {total} in total',
    irreversible: "Merging cannot be undone",
    submit: "Merge",
    errorTitle: "Could not merge subcategories",
  },
  archive: {
    action: "Delete this category",
  },
  archiveConfirm: {
    title: "Delete this category?",
    confirm: "Delete",
  },
  system: {
    locked: "System categories cannot be changed or deleted.",
    invalid: "Invalid system category type or parent.",
    parentLocked: "You cannot add subcategories under a system main category.",
    nameReserved:
      '"Special income", "Refund", and "Reimbursement" are reserved by the system. Choose another name.',
  },
  search: {
    placeholder: "Search {typeLabel} categories",
  },
  create: {
    title: "Add category",
    failure: "Could not add category",
  },
  iconField: {
    searchPlaceholder: "e.g. beer, pets, rent",
  },
  batchDelete: {
    confirmTitle: "Delete {count} subcategories?",
    deleted: "Deleted {count} subcategories",
    nothingDeleted: "No subcategories were deleted",
    skipped: "{count} subcategories were already deleted",
    unit: "subcategories",
  },
  systemNames: {
    special_income: "Special income",
    refund: "Refund",
    reimbursement: "Reimbursement",
    system_expense: "System",
    consumption_tax: "Tax",
    discount: "Discounts & points",
    transfer_fee: "Fees",
  },
} as const satisfies LocaleMessages["category"];
