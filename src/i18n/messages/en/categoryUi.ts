import type { LocaleMessages } from "../../localeMessagesType";

export const categoryUi = {
  CategoryList: {
    emptyTitle: "No categories yet",
    emptyTypeTitle: "No {type} categories yet",
    editTitle: "Edit category",
    nameLabel: "Category name",
    save: "Save",
  },
  CategoryForm: {
    nameLabel: "Category name",
    namePlaceholder: "e.g. Dining, Salary, Transport",
    typeLabel: "Category type",
    parentHelper: "Leave empty for a main category",
    parentLabel: "Parent category",
    noParent: "No parent",
  },
  CategoriesActionState: {
    createFailed: "Could not add category",
    updateFailed: "Could not update category",
    sortFailed: "Could not save category order",
  },
  useCategoryList: {
    sortFailedMessage: "Could not save category order. Please try again later.",
  },
  CategoryIconField: {
    fieldLabel: "Category icon",
  },
  CategoryDialogActions: {
    cancel: "Cancel",
  },
} as const satisfies LocaleMessages["categoryUi"];
