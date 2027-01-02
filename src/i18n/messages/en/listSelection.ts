import type { LocaleMessages } from "../../localeMessagesType";

export const listSelection = {
  clearAll: "Deselect all",
  delete: "Delete {count} {unit}",
  enter: "Select",
  exit: "Done",
  selectAll: "Select all",
  selected: "{count} {unit} selected",
  listRowSwipe: {
    copy: "Copy",
    delete: "Delete",
    deleteSuccess: "Deleted",
  },
} as const satisfies LocaleMessages["listSelection"];
