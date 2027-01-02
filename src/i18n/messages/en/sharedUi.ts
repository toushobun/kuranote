import type { LocaleMessages } from "../../localeMessagesType";

export const sharedUi = {
  ItemIconField: {
    currentIcon: "Current {fieldLabel}: {iconLabel}",
    title: "Choose icon",
    searchLabel: "Search icons",
    all: "All",
    selectIcon: "Choose {label} icon",
    cancel: "Cancel",
    confirm: "OK",
  },
  GroupedIconPicker: {
    currentIcon: "Current {fieldLabel}: {iconLabel}",
    title: "Choose icon",
    searchLabel: "Search icons",
    iconCount: "{count} icons",
    selectIcon: "Choose {label} icon",
    cancel: "Cancel",
    confirm: "OK",
  },
  useInstantSetting: {
    failure: "Couldn’t save",
    success: "Saved",
  },
  OperationFeedbackDialogs: {
    cancel: "Cancel",
    confirm: "Confirm",
    delete: "Delete",
    close: "Close",
  },
  ErrorState: {
    description: "Please try again later, or go back and try again.",
    title: "Something went wrong",
    retry: "Retry",
  },
  StepProgress: {
    completed: "Completed",
    upcoming: "Not started",
  },
  SearchIllustration: {
    empty: "No results illustration",
    guide: "Search guide illustration",
  },
  LoadingState: {
    description: "Loading data, please wait.",
    title: "Loading",
  },
} as const satisfies LocaleMessages["sharedUi"];
