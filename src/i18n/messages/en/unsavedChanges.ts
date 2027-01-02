import type { LocaleMessages } from "../../localeMessagesType";

export const unsavedChanges = {
  title: "Unsaved changes",
  description: "Your changes have not been saved. Save them?",
  discardDescription: "Your changes have not been saved. Discard them?",
  continueEditing: "Keep editing",
  discard: "Discard changes",
  saveAndExit: "Save and exit",
  saveSuccess: "Saved",
} as const satisfies LocaleMessages["unsavedChanges"];
