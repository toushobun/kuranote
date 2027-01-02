import type { LocaleMessages } from "../../localeMessagesType";

export const categoryErrors = {
  categoryError: {
    archiveFailed: "Could not delete the category.",
    categoryInvalid: "Invalid category.",
    createFailed:
      "Could not add the category. Check whether the name is already used, or try again later.",
    iconInvalid: "Choose a category icon from the icon library.",
    ledgerInvalid: "This ledger does not exist or was deleted.",
    mergeConflict: "The subcategory changed. Refresh the page and try again.",
    mergeFailed: "Could not merge the subcategories. Please try again later.",
    mergeInvalid:
      "You can only merge two subcategories that are both expense or both income.",
    moveFailed: "Could not move the subcategory. Please try again later.",
    nameConflict:
      'The target main category already has a subcategory with that name. Use "Merge into another subcategory" instead.',
    nameRequired: "Enter a category name.",
    nameTooLong: "Category name can be at most 100 characters.",
    orderInvalid: "Invalid category order.",
    parentInvalid: "Invalid main category.",
    permissionDenied: "Only the ledger owner or admins can manage categories.",
    reorderConflict:
      "The category list changed. Refresh the page and try again.",
    reorderFailed: "Could not save category order. Please try again later.",
    recordCountsLoadFailed:
      "Could not load record counts. Please try again later.",
    typeInvalid: "Invalid category type.",
    updateFailed:
      "Could not update the category. Check whether the name is already used, or try again later.",
  },
  categoryLoadError: {
    categoriesLoadFailed: "Could not load categories. Please try again later.",
    parentLoadFailed: "Could not load main categories. Please try again later.",
    siblingsLoadFailed:
      "Could not load sibling categories. Please try again later.",
    summariesLoadFailed:
      "Could not load category info. Please try again later.",
  },
  categoryWriteError: {
    archiveFailed: "Could not delete the category. Please try again later.",
    createFailed: "Could not create the category. Please try again later.",
    updateFailed: "Could not update the category. Please try again later.",
  },
} as const satisfies LocaleMessages["categoryErrors"];
