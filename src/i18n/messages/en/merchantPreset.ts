import type { LocaleMessages } from "../../localeMessagesType";

export const merchantPreset = {
  chooserTitle: "Add merchant",
  fromPreset: "Add from presets",
  manual: "Add manually",
  title: "Add merchants from presets",
  noTemplate: "No merchant presets available",
  close: "Close",
  cancel: "Cancel",
  submit: "Add {count} merchants",
  success: "Added {count} merchants",
  failureTitle: "Could not add",
  loading: "Loading preset merchants…",
  loadFailureTitle: "Could not load",
  nameMatch: {
    title: '"{name}" is in the presets',
    fill: "Fill in the form",
    add: "Add it",
    dismiss: "Don't use the preset",
  },
  checklist: {
    added: "Added",
    groupCheckboxLabel: 'Select all merchants in "{name}"',
    groupSelectedCount:
      "{selected} / {total}{addedPresent, select, true { · {added} added} other {}}",
  },
} as const satisfies LocaleMessages["merchantPreset"];
